import type { Diagnostic, OoxmlPackage, OoxmlPart } from "@ooxml-tools/ooxml-core";
import { DiagnosticSeverity } from "@ooxml-tools/ooxml-core";

const TEXT_DECODER = new TextDecoder();
const TEXT_ENCODER = new TextEncoder();

// .rels 경로 → 그 안의 Target 이 기준으로 삼는 베이스 디렉토리.
//   "_rels/.rels"                → ""            (패키지 루트)
//   "ppt/slides/_rels/s.xml.rels" → "ppt/slides/"
function relsBaseDir(relsPath: string): string {
  const match = relsPath.match(/^((?:[^/]+\/)*)_rels\/(.+)\.rels$/);
  return match ? (match[1] ?? "") : "";
}

// 베이스 디렉토리 + 상대 Target → 정규화된(선행 슬래시 없는) 파트 경로.
// 외부 URL(TargetMode 누락이라도 scheme:// 형태)은 null 로 건너뛴다.
function resolveTarget(baseDir: string, target: string): string | null {
  if (/^[a-z][a-z0-9+.-]*:\/\//i.test(target)) return null;
  const combined = target.startsWith("/") ? target.slice(1) : baseDir + target;
  const segments: string[] = [];
  for (const seg of combined.split("/")) {
    if (seg === "" || seg === ".") continue;
    if (seg === "..") segments.pop();
    else segments.push(seg);
  }
  return segments.join("/");
}

// 하나의 .rels XML 에서, 패키지에 존재하지 않는 파트를 가리키는 Relationship 을
// 제거한다. 제거된 대상 경로 목록과 정리된 XML 을 돌려준다.
function stripDanglingRelationships(
  xml: string,
  baseDir: string,
  present: Set<string>,
): { xml: string; dropped: string[] } {
  const dropped: string[] = [];
  const cleaned = xml.replace(/<Relationship\b[^>]*\/>/g, (tag) => {
    if (/TargetMode\s*=\s*"External"/i.test(tag)) return tag;
    const match = tag.match(/\bTarget\s*=\s*"([^"]+)"/);
    if (!match) return tag;
    const resolved = resolveTarget(baseDir, match[1] ?? "");
    if (resolved !== null && resolved !== "" && !present.has(resolved)) {
      dropped.push(resolved);
      return "";
    }
    return tag;
  });
  return { xml: cleaned, dropped };
}

/**
 * MS SDK 는 관계(rel)가 가리키는 파트가 패키지에 없으면 패키지 로드 단계에서
 * 예외를 던지며 검증 전체를 중단한다(예: thumbnail 만 빠진 재가공 파일).
 *
 * 이 함수는 검증 직전에 그런 dangling 관계를 .rels 에서 제거해 나머지 파트가
 * 정상적으로 검증되도록 하고, 제거한 관계는 진단으로 보고한다(정보 손실 없음).
 */
export function sanitizeDanglingRelationships(pkg: OoxmlPackage): {
  pkg: OoxmlPackage;
  diagnostics: Diagnostic[];
} {
  const present = new Set(
    [...pkg.parts.keys()].map((key) => key.replace(/^\/+/, "")),
  );
  const diagnostics: Diagnostic[] = [];
  const newParts = new Map<string, OoxmlPart>();
  let changed = false;

  for (const [path, part] of pkg.parts) {
    if (!path.endsWith(".rels")) {
      newParts.set(path, part);
      continue;
    }

    const baseDir = relsBaseDir(path.replace(/^\/+/, ""));
    const xml = TEXT_DECODER.decode(part.data);
    const { xml: cleaned, dropped } = stripDanglingRelationships(xml, baseDir, present);

    if (dropped.length === 0) {
      newParts.set(path, part);
      continue;
    }

    changed = true;
    newParts.set(path, { path, data: TEXT_ENCODER.encode(cleaned) });
    for (const target of dropped) {
      diagnostics.push({
        severity: DiagnosticSeverity.error,
        code: "MSVAL_MISSING_PART",
        message: `Relationship target "${target}" does not exist in the package`,
        source: "ms-validator",
        partPath: path,
      });
    }
  }

  if (!changed) return { pkg, diagnostics };
  return { pkg: { ...pkg, parts: newParts }, diagnostics };
}
