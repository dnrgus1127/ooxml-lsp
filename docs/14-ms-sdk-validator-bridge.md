# 14. MS Open XML SDK Validator Bridge

## 목적

Microsoft Open XML SDK의 `OpenXmlValidator`를 LSP 서버에 통합해 OOXML 검증을 **Office reference implementation 수준**으로 끌어올린다. 현재 MVP의 semantic validation에 더해 ECMA-376 / ISO 29500 XSD 위반 + Office가 실제로 거부하는 의미 룰(SemanticConstraint, MarkupCompatibility, Strict/Transitional dispatch)을 자동 캐치한다.

```text
사용자가 part XML 편집
  → LSP diagnostic으로 즉시 밑줄 표시
  → 의미 위반 (broken r:id, unknownStyleId 등)  ← 우리 엔진 (이미 동작)
  → XSD 위반 (unknown element/attribute, type mismatch, 등)  ← MS SDK
  → Office 호환성 위반 (Strict/Transitional, mc:*, 버전별 mode)  ← MS SDK
```

## 11번 문서와의 연결

```text
11-risk-and-decisions.md
  - 결정 5: semantic validation 우선, XSD 전체 검증은 후순위
  - 후속 확장: "Open XML SDK validator bridge (+1개월)"
```

본 문서는 이 후속 확장 경로를 구체적인 작업 계획으로 풀어낸 것이다. 결정 5는 그대로 유지하되, 본 작업이 끝나면 "XSD 전체 검증"이라는 후순위 항목이 해소된다.

## 적용 배경

```text
- 타겟 클라이언트: Electron 기반 데스크탑 앱 (현재 VS Code 확장이 1차, 향후 별도 데스크탑 앱 가능)
- 호환성 우선순위: Microsoft Office가 실제로 받아들이는 변형까지 모두 커버
- 브라우저 LSP는 본 문서 범위 외 (docs/01과 docs/03이 별도 웹 에디터를 MVP 외로 둠)
```

브라우저 호환이 필요해지면 `libxml2(WASM) + ECMA-376 XSD`를 fallback validator로 별도 추가한다. 본 문서에서는 다루지 않는다.

## 대안 비교 (요약)

| 옵션 | OOXML 호환성 | 브라우저 동작 | 첫 설치 부담 | 운영 부담 |
|------|--------------|----------------|---------------|------------|
| **MS Open XML SDK (.NET sidecar)** | ✅ 최고 (공식 ref impl) | ❌ | 25–60 MB (AOT) | RID별 prebuild + codesign |
| libxml2 + ECMA-376 XSD (WASM) | ⚠️ XSD 표준만, Office 변형 모름 | ✅ | ~20 MB | 작음 |
| 순수 TS XSD 구현 | ❌ 부분 | ✅ | 작음 | 매우 큼 (구현 비용) |

→ 본 문서의 조건(Electron + 호환성 최우선)에서는 **MS Open XML SDK** 채택. 자세한 trade-off 표는 `docs/11`의 후속 확장 표와 함께 본 절을 참조.

## MS SDK가 제공하는 추가 가치

XSD 표준만으로는 표현되지 않지만 Office가 실제로 강제하는 룰들:

```text
- FileFormatVersions mode
  Office2007 / 2010 / 2013 / 2016 / 2019 / Microsoft365
  → "이 파일이 Word 2013에서도 열리는가" 같은 질문이 가능

- Strict vs Transitional 자동 dispatch
  ISO 29500 Strict와 Transitional이 일부 영역에서 모순됨
  → MS SDK는 xmlns로 자동 판별

- SemanticConstraint
  XSD가 표현 못 하는 cross-part 의미 룰
  예: <w:numPr><w:numId w:val="3"/> → numbering.xml에 <w:num w:numId="3"/> 존재해야 함

- MarkupCompatibility (mc:*)
  <mc:AlternateContent>의 fallback 영역은 검증 대상에서 자동 제외
  → libxml은 "unknown element"로 false-positive

- 버전별 namespace 변형
  Office 2016+ DrawingML SVG 등 새 namespace는 모드에 따라 인식
```

우리 docx-engine / pptx-engine이 이미 직접 구현한 의미 진단의 상당수가 **SemanticConstraint 카탈로그의 부분집합**이다. MS SDK가 우리가 못 잡는 의미 위반까지 폭넓게 캐치한다.

## 아키텍처

```text
┌──────────────────────────────────────────────────────────┐
│ Electron app  (VS Code Extension 또는 별도 데스크탑 앱)  │
│                                                          │
│   vscode-languageclient (또는 stdio client)              │
└──────────────────────┬───────────────────────────────────┘
                       │  LSP JSON-RPC
                       ▼
┌──────────────────────────────────────────────────────────┐
│ @ooxml-tools/lsp-server  (Node child process)            │
│                                                          │
│   ┌────────────────────────────────────────────────┐    │
│   │ OoxmlWorkspace                                 │    │
│   │   - loadPackage / updatePart                   │    │
│   │   - dispatchAnalyze(pkg)   ← 우리 의미 진단     │    │
│   │   - msValidator.validate(pkg)  ← 본 문서 추가   │    │
│   │   - merge & publishAllPartDiagnostics          │    │
│   └────────────────────┬───────────────────────────┘    │
│                        │ stdio NDJSON (JSON-RPC-like)    │
│                        ▼                                 │
│   ┌────────────────────────────────────────────────┐    │
│   │ ooxml-msvalidator (native AOT 바이너리, 별도 PID) │    │
│   │                                                │    │
│   │   .NET 8 + DocumentFormat.OpenXml              │    │
│   │     - OpenXmlPackage.Open(stream)              │    │
│   │     - OpenXmlValidator.Validate(pkg, version)  │    │
│   │     - ValidationErrorInfo[] → NDJSON          │    │
│   └────────────────────────────────────────────────┘    │
└──────────────────────────────────────────────────────────┘
```

### 데이터 흐름

```text
1. 사용자가 part XML 편집 → didChange
2. lsp-server: SDK.updatePart → 우리 의미 진단 즉시 발행 (debounce 100ms)
3. 동시에 msValidator에 검증 요청 NDJSON 전송
4. msValidator: ValidationErrorInfo[] 반환
5. lsp-server: SDK Diagnostic 모델로 정규화 + 기존 진단과 머지
6. publishAllPartDiagnostics → VS Code 밑줄 갱신
```

핵심: **always-on 빠른 의미 진단 + on-write 정확한 XSD/Office 검증**의 2계층. msValidator가 cold start 중이거나 죽어도 사용자는 의미 진단을 계속 받는다.

## 패키지 구조

```text
packages/
 ├─ ms-validator/                # @ooxml-tools/ms-validator (TS wrapper)
 │   ├─ src/
 │   │   ├─ spawn.ts             # child_process spawn + lifecycle (restart on crash)
 │   │   ├─ protocol.ts          # NDJSON 요청/응답 타입
 │   │   ├─ normalize.ts         # ValidationErrorInfo → SDK Diagnostic
 │   │   ├─ binPath.ts           # OS/arch별 바이너리 경로 해소
 │   │   └─ index.ts             # createMsValidator() public API
 │   └─ package.json
 │
 ├─ ms-validator-bin/            # 네이티브 바이너리 prebuild 저장소 (per RID)
 │   ├─ osx-arm64/ooxml-msvalidator
 │   ├─ osx-x64/ooxml-msvalidator
 │   ├─ win-x64/ooxml-msvalidator.exe
 │   ├─ linux-x64/ooxml-msvalidator
 │   └─ package.json             # optionalDependencies 패턴 (RID별 분리 패키지화 가능)
 │
dotnet/
 ├─ OoxmlValidatorService/
 │   ├─ OoxmlValidatorService.csproj   # .NET 8 + PublishAot=true
 │   ├─ Program.cs                     # stdin NDJSON loop, stdout response
 │   ├─ Validate.cs                    # OpenXmlValidator wrapper
 │   ├─ Errors.cs                      # ValidationErrorInfo → JSON
 │   └─ FileFormatVersion.cs           # version mode 매핑
 └─ README.md                          # 빌드 명령, RID 매트릭스
```

`dotnet/` 디렉토리는 monorepo에 함께 두지만 pnpm workspace 외부. CI가 `dotnet publish` 결과를 `packages/ms-validator-bin/<rid>/`에 복사한다.

## 통합 지점

```ts
// packages/lsp-server/src/workspace.ts
import { dispatchAnalyze } from "@ooxml-tools/sdk";
import { createMsValidator, MsValidator } from "@ooxml-tools/ms-validator";

class OoxmlWorkspace {
  private msValidator?: MsValidator;

  async start() {
    try {
      this.msValidator = await createMsValidator({
        version: this.config.fileFormatVersion ?? "Microsoft365",
      });
    } catch (err) {
      // 바이너리가 없거나(WSL 등) sidecar spawn 실패 → 옵셔널 기능 disable, 의미 진단만 동작
      this.connection.console.warn(`ms-validator unavailable: ${err}`);
    }
  }

  async onPackageLoaded(params: PackageLoadedParams) {
    const pkg = await loadFromParams(params);
    const semantic = dispatchAnalyze(pkg);
    const ms = this.msValidator
      ? await this.msValidator.validatePackage(pkg).catch(() => [])
      : [];
    const merged = [...semantic.diagnostics, ...ms];
    publishAllPartDiagnostics(this.connection, params.packageId, merged);
  }
}
```

LSP 측의 `diagnostics/convert.ts`는 변경 없음 — `ms-validator`가 미리 SDK Diagnostic 모델로 정규화하기 때문.

## NDJSON 프로토콜 (Node ↔ .NET)

```text
Request  (stdin → .NET):
  {"id":"req-1","method":"validate","params":{
     "packageBytes":"<base64>",
     "fileFormatVersion":"Microsoft365"
  }}

Response (.NET → stdout):
  {"id":"req-1","ok":true,"diagnostics":[
     {"severity":"error","code":"Sch_UnexpectedElementContent",
      "message":"...","partUri":"/word/document.xml",
      "xpath":"/w:document/w:body/w:p[3]","line":42,"column":5}
  ]}

Error (.NET → stdout):
  {"id":"req-1","ok":false,"error":{"code":"E_LOAD","message":"..."}}
```

요청 단위로 ID를 붙여 동시 요청 안전. 검증 1건당 평균 50–200 ms, debounce + LRU 캐시(파일 hash 키)로 사용자 체감 부담 최소화.

## Validation 모드

```ts
type FileFormatVersion =
  | "Office2007"
  | "Office2010"
  | "Office2013"
  | "Office2016"
  | "Office2019"
  | "Microsoft365";          // 기본값
```

VS Code settings에 노출:

```text
"ooxml.validation.fileFormatVersion": "Microsoft365",
"ooxml.validation.deepValidate":      "on-change" | "on-save" | "manual",
"ooxml.validation.enableMsValidator": true
```

`manual`은 명령 `OOXML: Deep Validate (Office-compatible)`로 한 번씩만 실행.

## 작업 계획 (Phase C — `ms-validator-bridge`)

| Task | 작업 | 추정 | 의존 |
|------|------|------|------|
| **C1** | `dotnet/OoxmlValidatorService` .NET 8 AOT 프로젝트 + stdin NDJSON main loop + OpenXmlValidator wrapper + Validate ↔ JSON 매핑 | 3–5d | — |
| **C2** | `@ooxml-tools/ms-validator` TS wrapper (spawn lifecycle, protocol types, ValidationErrorInfo → SDK Diagnostic 정규화) | 2–3d | C1 |
| **C3** | `dotnet publish -p:PublishAot=true` per RID 매트릭스 (osx-arm64 / osx-x64 / win-x64 / linux-x64) + `packages/ms-validator-bin/<rid>/` 자산 정리 + GitHub Actions matrix 빌드 | 2d | C1 |
| **C4** | `packages/lsp-server/src/workspace.ts` 통합 (양쪽 진단 머지, sidecar lifecycle, `ooxml.validation.*` 설정 토글) + VS Code 명령 `ooxml.deepValidate` | 2–3d | C2, C3 |
| **C5** | E2E fixture 추가 (XSD-only violation / SemanticConstraint / mc:AlternateContent / Strict vs Transitional / version-specific element) + 회귀 테스트 | 3–5d | C4 |
| **C6** | Sidecar robustness (crash 자동 재시작, 진행 timeout, debounce, LRU 캐시, slowness telemetry, macOS codesign + notarization 자동화) | 2–3d | C4 |
| **합계** | | **2–3주** | |

각 task는 atomic commit과 TDD 사이클을 유지한다 (`docs/08`의 개발 원칙 유지).

## 운영 고려사항

### AOT 컴파일

```text
- .NET 8 PublishAot=true
- 단일 native 바이너리, JIT 불필요
- cold start 50–100 ms (JIT publish 대비 5–10배 빠름)
- 디스크 25–40 MB / RID (JIT publish는 80–100 MB)
- 일부 reflection trimming 경고 → DocumentFormat.OpenXml에 trimming hint 추가 필요할 수 있음
- 호환 안 되는 코드 경로 발견 시 fallback: JIT publish (사이즈 비용만 증가)
```

### 멀티 RID 매트릭스

```text
필수: osx-arm64, win-x64
권장: osx-x64, linux-x64
선택: win-arm64
```

GitHub Actions matrix로 자동화. `npm pack` 시 RID별 분리 패키지(`@ooxml-tools/ms-validator-bin-osx-arm64` 등)로 optionalDependencies 패턴 가능 → 사용자 OS에 맞는 바이너리만 다운로드.

### macOS 보안

```text
- Electron 앱 배포 시: codesign (Developer ID) + notarization (Apple notary)
- 우리 sidecar 바이너리도 동일 codesign 필요 (그렇지 않으면 macOS Gatekeeper 차단)
- 이미 Electron 배포 파이프라인이 있는 조직에서는 sidecar를 같은 절차에 끼우면 됨
- 추가 비용 없음
```

### 브라우저 호환

```text
- 본 sidecar는 Node child_process 기반 → 브라우저에서 동작 불가
- 브라우저 시나리오가 도입되면 별도 fallback validator (libxml2 WASM) 추가
- ms-validator는 createMsValidator() 실패 시 silently 비활성화되므로 브라우저 빌드는 자동으로 비-MS 모드로 동작
```

## 리스크 및 완화

### R1. AOT 호환성

```text
위험: DocumentFormat.OpenXml의 일부 reflection 사용이 AOT trimmer에 의해 제거되어 런타임 오류
완화: AOT 빌드 시 trim warning 0 만들기, 실패 시 JIT publish로 fallback
검증: C5 단계에서 RID별 smoke test (각 OS에서 1 패키지 validate 성공)
```

### R2. Sidecar 사망

```text
위험: 검증 중 .NET 예외나 OOM으로 sidecar 죽음 → 이후 검증 모두 실패
완화: spawn.ts에서 unexpected exit 감지 시 자동 재시작 (max 3 retries / 1 minute), 4번째 실패 시 ms-validator 비활성화 + 사용자 알림
검증: C6 단계에서 인위적 crash 시 의미 진단은 계속 동작하는지 확인
```

### R3. 첫 응답 지연

```text
위험: cold start ~100 ms × 검증 ~100 ms = 첫 검증 ~200 ms 체감
완화: lsp-server start 시점에 sidecar 미리 spawn + warmup (빈 패키지 validate 1회), debounce 250 ms 적용
검증: C5에서 P99 응답 시간 측정, 임계 초과 시 추가 워밍업 전략
```

### R4. 사이즈 인지 부담

```text
위험: VS Code 확장 첫 설치 시 +25–60 MB / RID 다운로드 부담
완화: optionalDependencies로 사용자 OS 바이너리만 다운로드, 그래도 부담이면 deep validate를 manual 명령으로만 동작시키고 바이너리는 lazy 다운로드 (다음 단계 옵션)
검증: 설치 사이즈 측정, Marketplace 기준치(권장 100 MB 이하) 준수
```

### R5. .NET runtime 버전 drift

```text
위험: .NET 9, 10이 나오면 의존 라이브러리(DocumentFormat.OpenXml)도 함께 업데이트 부담
완화: self-contained 빌드라 사용자 환경에 .NET 설치 불필요. 우리만 정기적으로 .NET LTS 따라 업그레이드
```

## MVP 외 확장 (본 작업 이후)

```text
- libxml2 (WASM) fallback validator: 브라우저 LSP / web extension 지원 시
- Quick Fix (vscode CodeAction): "Add missing required attribute" 등 MS SDK 진단 + 자동 패치
- Performance: 매우 큰 worksheet 검증 시 part 단위 lazy validate
- 통계 텔레메트리: SemanticConstraint 위반의 분포를 익명 수집해 우리 의미 진단의 우선 보강 영역 파악
- LLM 통합 (docs/10): MS SDK 진단을 LLM 입력으로 사용해 자동 수정 제안
```

## 본 작업 완료 후 받게 되는 가치

```text
- VS Code/Electron 사용자 입장: "Word/Excel/PowerPoint가 실제로 거부하는 OOXML 위반"이
  편집기 안에서 실시간으로 밑줄/경고로 표시됨
- SDK 사용자 입장: dispatchAnalyze(pkg, { ms: "deep" }) 옵션 하나로 동일 정확도 검증을
  외부 도구 없이 호출 가능 (.NET 런타임이 있는 환경 한정)
- 개발 흐름: 우리 의미 진단(빠르지만 부분)과 MS 진단(정확하지만 무거움)이 자연스럽게
  계층화 → 향후 룰 확장은 우리 엔진 또는 SDK 어느 쪽이든 단계적 가능
```

## 외부 배포 상태

`@ooxml-tools/lsp-server`는 외부 Electron 앱에서 child process로 실행하는 대표 패키지로 제공한다. MS 검증이 핵심 기능이므로 `lsp-server`와 `ms-validator`는 모두 `@ooxml-tools/ms-validator-bin`을 런타임 의존성으로 가진다.

바이너리 자동 탐색이 실패하는 환경에서는 다음 옵션을 사용한다.

```bash
ooxml-lsp --ms-validator-bin "C:\tools\ooxml-msvalidator.exe"
```

환경변수도 지원한다.

```text
OOXML_MS_VALIDATOR_BIN
OOXML_MS_VALIDATOR_VERSION
OOXML_DEEP_VALIDATE
OOXML_ENABLE_MS_VALIDATOR=false
```

외부 앱 패키징과 custom request 흐름은 `docs/15-external-lsp-distribution.md`를 기준 문서로 둔다.
