import path from "node:path";
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";

export class MsValidatorUnavailableError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "MsValidatorUnavailableError";
  }
}

// Maps Node's process.platform + process.arch to .NET RID.
function toRid(platform: string, arch: string): string | undefined {
  if (platform === "darwin" && arch === "arm64") return "osx-arm64";
  if (platform === "darwin" && arch === "x64") return "osx-x64";
  if (platform === "win32" && arch === "x64") return "win-x64";
  if (platform === "linux" && arch === "x64") return "linux-x64";
  return undefined;
}

// Returns the absolute path to the sidecar binary for the current platform/arch.
export function resolveBinPath(
  platform = process.platform,
  arch = process.arch,
): string {
  const rid = toRid(platform, arch);
  if (rid === undefined) {
    throw new MsValidatorUnavailableError(
      `Unsupported platform/arch: ${platform}/${arch}`,
    );
  }

  const exe = platform === "win32" ? "ooxml-msvalidator.exe" : "ooxml-msvalidator";
  const thisDir = path.dirname(fileURLToPath(import.meta.url));
  const require = createRequire(import.meta.url);
  const baseDirs = [
    path.resolve(thisDir, "../../ms-validator-bin"),
    path.resolve(thisDir, "../vendor/ms-validator"),
  ];

  try {
    baseDirs.push(path.dirname(require.resolve("@ooxml-tools/ms-validator-bin/package.json")));
  } catch {
    // 패키지가 선택적으로 제공되지 않는 환경에서는 아래 존재 여부 검사에서 처리한다.
  }

  const binPath = baseDirs
    .map((baseDir) => path.resolve(baseDir, rid, exe))
    .find((candidate) => fs.existsSync(candidate));

  if (binPath === undefined) {
    throw new MsValidatorUnavailableError(
      `ms-validator binary not found for ${rid}/${exe}`,
    );
  }

  return binPath;
}
