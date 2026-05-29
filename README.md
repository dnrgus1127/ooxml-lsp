# OOXML LSP

OOXML(XLSX / DOCX / PPTX) 분석을 위한 **독립 SDK + Language Server + VS Code 확장** 모노레포.

공통 OOXML Core 위에 포맷별 Semantic Engine(XLSX / DOCX / PPTX)을 두고, 그 위에서 LSP 서버와 VS Code 커스텀 에디터를 제공한다. Microsoft Open XML SDK 기반 .NET 사이드카로 심층 검증(Deep Validate)까지 수행한다.

## 주요 기능

- OOXML 패키지(OPC) 파싱 및 내부 XML part 탐색
- XLSX / DOCX / PPTX 포맷별 Semantic Graph 구축
- LSP 기반 diagnostics · hover · completion · definition
- VS Code 커스텀 에디터로 `.xlsx` / `.docx` / `.pptx` 내부 XML 직접 편집
- MS Open XML SDK 브리지를 통한 Office 호환 심층 검증

## 요구 사항

| 도구 | 버전 |
|---|---|
| Node.js | `>= 20.0.0` |
| pnpm | `>= 9.0.0` |
| .NET SDK | `>= 8.0` (ms-validator 사이드카 빌드 시) |
| VS Code | `>= 1.85.0` (확장 실행 시) |

## 개발

```bash
# 의존성 설치
pnpm install

# 전체 빌드
pnpm build

# 테스트
pnpm test
pnpm test:watch
pnpm test:coverage

# 린트 / 타입 체크 / 포맷
pnpm lint
pnpm typecheck
pnpm format
```

### ms-validator 네이티브 바이너리 빌드

`packages/ms-validator-bin`은 .NET 기반 OOXML 검증 사이드카를 RID별로 prebuild한다.

```bash
cd packages/ms-validator-bin
pnpm build:osx-arm64   # 또는 osx-x64 / linux-x64 / win-x64
```

## 외부 Electron 앱에서 LSP 사용

외부 앱이 LSP 기능을 사용하려면 `sdk`를 직접 import하기보다 `@ooxml-tools/lsp-server`를 child process로 실행한다. `lsp-server`는 내부 semantic engine과 MS Open XML SDK 기반 `ms-validator`를 연결하고, 결과를 LSP diagnostics로 발행한다.

```ts
import { spawn } from "node:child_process";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const server = spawn(process.execPath, [
  require.resolve("@ooxml-tools/lsp-server/dist/bin.js"),
]);
```

기본 배포 단위는 `@ooxml-tools/lsp-server`이며, ms-validator 바이너리는 `@ooxml-tools/ms-validator-bin` 의존성 또는 `vendor/ms-validator` 경로에서 자동 탐색한다. 특수 환경에서는 직접 경로를 지정할 수 있다.

```bash
ooxml-lsp --ms-validator-bin "C:\tools\ooxml-msvalidator.exe"
```

자세한 패키징 및 custom request 흐름은 [15 · 외부 앱용 LSP 배포 전략](./docs/15-external-lsp-distribution.md)을 참고한다.

## 패키지 구조

```
packages/
  ooxml-core/         # OPC/OOXML 파싱 코어 (XML AST, ZIP, 관계 그래프)
  xlsx-engine/        # XLSX Semantic Engine (Workbook 모델)
  docx-engine/        # DOCX Semantic Engine (Document 모델)
  pptx-engine/        # PPTX Semantic Engine (Presentation 모델)
  sdk/                # 위 엔진들을 묶은 공개 SDK 진입점
  ms-validator/       # MS Open XML SDK 브리지 (Node ↔ .NET sidecar)
  ms-validator-bin/   # RID별 prebuilt .NET 사이드카 바이너리
  lsp-server/         # vscode-languageserver 기반 LSP 서버 (`ooxml-lsp` bin)
  vscode-extension/   # VS Code 커스텀 에디터 + LSP 클라이언트
  test-fixtures/      # 공유 테스트 픽스처 (xlsx/docx/pptx)
dotnet/
  OoxmlValidatorService/  # ms-validator 사이드카 .NET 소스
```

의존 방향: `ooxml-core` → `*-engine` → `sdk` / `ms-validator` → `lsp-server` → `vscode-extension`.

## 문서

전체 설계 문서는 [`docs/`](./docs/README.md) 디렉터리에 있다. 핵심 진입점:

- [01 · 제품 비전](./docs/01-product-vision.md)
- [02 · 아키텍처 개요](./docs/02-architecture-overview.md)
- [03 · Monaco/LSP 통합](./docs/03-monaco-lsp-integration.md)
- [07 · MVP 범위](./docs/07-mvp-scope.md)
- [08 · 개발 로드맵](./docs/08-development-roadmap.md)
- [09 · 패키지 구조](./docs/09-package-structure.md)
- [14 · MS SDK Validator 브리지](./docs/14-ms-sdk-validator-bridge.md)
- [15 · 외부 앱용 LSP 배포 전략 및 연결 흐름도](./docs/15-external-lsp-distribution.md)

## 상태

MVP 단계(Phase B 진행 중). 세 포맷 모두 VS Code에서 내부 XML 진단 / 호버 / 정의 이동이 동작하는 시점을 MVP 종료선으로 한다.
