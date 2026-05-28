# 09. Package Structure

## Monorepo 권장

패키지 매니저:

```text
pnpm workspace
```

## 구조

```text
packages/
 ├─ ooxml-core/
 │   ├─ src/
 │   │   ├─ opc/
 │   │   ├─ relationships/
 │   │   ├─ content-types/
 │   │   ├─ xml/
 │   │   └─ package-model/
 │   └─ package.json
 │
 ├─ xlsx-engine/
 │   ├─ src/
 │   │   ├─ workbook/
 │   │   ├─ worksheet/
 │   │   ├─ shared-strings/
 │   │   ├─ styles/
 │   │   ├─ formulas/
 │   │   ├─ tables/
 │   │   └─ graph/
 │   └─ package.json
 │
 ├─ docx-engine/
 │   ├─ src/
 │   │   ├─ document/
 │   │   ├─ styles/
 │   │   ├─ numbering/
 │   │   └─ graph/
 │   └─ package.json
 │
 ├─ pptx-engine/
 │   ├─ src/
 │   │   ├─ presentation/
 │   │   ├─ slide/
 │   │   ├─ slide-layout/
 │   │   ├─ slide-master/
 │   │   └─ graph/
 │   └─ package.json
 │
 ├─ sdk/
 │   ├─ src/
 │   │   ├─ index.ts
 │   │   ├─ xlsx.ts
 │   │   ├─ docx.ts
 │   │   ├─ pptx.ts
 │   │   ├─ diagnostics.ts
 │   │   ├─ hover.ts
 │   │   ├─ definition.ts
 │   │   └─ serialization.ts
 │   └─ package.json
 │
 ├─ ms-validator/
 │   ├─ src/
 │   │   ├─ index.ts
 │   │   ├─ binPath.ts
 │   │   └─ sidecar/
 │   └─ package.json
 │
 ├─ ms-validator-bin/
 │   ├─ osx-arm64/
 │   ├─ osx-x64/
 │   ├─ linux-x64/
 │   ├─ win-x64/
 │   └─ package.json
 │
 ├─ lsp-server/
 │   ├─ src/
 │   │   ├─ bin.ts
 │   │   ├─ server.ts
 │   │   ├─ providers/
 │   │   ├─ protocol.ts
 │   │   └─ workspace/
 │   └─ package.json
 │
 ├─ vscode-extension/
 │   ├─ src/
 │   │   ├─ extension.ts
 │   │   ├─ editor/
 │   │   ├─ explorer/
 │   │   └─ virtual-fs/
 │   └─ package.json
 │
 └─ test-fixtures/
     ├─ valid/
     ├─ broken-relationships/
     ├─ shared-string-errors/
     └─ formula-references/

dotnet/
 └─ OoxmlValidatorService/   # ms-validator 사이드카 .NET 소스
```

## 배포 패키지

```text
@ooxml-tools/sdk
  - 기존 프로젝트에 설치하는 기본 SDK
  - browser/Node.js 공통 API
  - ooxml-core와 xlsx-engine을 facade로 감싼다

@ooxml-tools/ms-validator
  - MS Open XML SDK 사이드카(.NET AOT 바이너리)를 호출하는 Node wrapper
  - lsp-server와 SDK 양쪽에서 deep validation에 사용

@ooxml-tools/ms-validator-bin
  - MS Open XML SDK 기반 네이티브 사이드카 바이너리
  - 초기 배포는 단일 패키지에 RID별 바이너리를 포함하고, 이후 optionalDependencies 분리를 검토한다

@ooxml-tools/lsp-server
  - SDK와 ms-validator를 LSP protocol로 노출하는 adapter
  - 외부 Electron 앱이 child process로 실행하는 기본 배포 단위
  - `ooxml-lsp` 바이너리 + esbuild로 번들된 `dist/bin.js` 제공

@ooxml-tools/vscode-extension
  - SDK와 LSP server를 사용하는 reference VS Code extension
  - 커스텀 에디터로 .xlsx/.docx/.pptx 내부 XML 직접 편집
```

## 의존성 방향

```text
vscode-extension
  → lsp client (lsp-server를 child process로 실행)
  → sdk (선택적 in-process 사용)

lsp-server
  → sdk
  → ms-validator
  → ms-validator-bin

ms-validator
  → ooxml-core
  → ms-validator-bin

sdk
  → ooxml-core
  → xlsx-engine
  → docx-engine
  → pptx-engine

xlsx-engine
  → ooxml-core

docx-engine
  → ooxml-core

pptx-engine
  → ooxml-core
```

`sdk`는 `ooxml-core`와 세 포맷별 엔진(`xlsx-engine` / `docx-engine` / `pptx-engine`)을 public facade 뒤에 묶고, 각 엔진은 공통 OPC/XML 기능을 위해 `ooxml-core`에 의존한다.

## 금지할 의존성

```text
ooxml-core → *-engine, sdk, lsp-server, ms-validator
*-engine   → sdk, lsp-server, ms-validator
sdk        → lsp-server, ms-validator, vscode-extension
ms-validator → sdk, lsp-server
```

도메인 엔진이 LSP에 의존하면 재사용성이 떨어진다.

SDK가 adapter에 의존하면 기존 프로젝트에 독립 라이브러리로 적용하기 어렵다.

`ms-validator`는 `ooxml-core`까지만 의존하고 SDK/LSP를 모르도록 유지해, LSP 서버 없이도 사이드카만 단독으로 호출할 수 있다.

## 테스트 전략

```text
- ooxml-core: unit test 중심
- xlsx-engine / docx-engine / pptx-engine: fixture 기반 semantic test
- sdk: public API contract test
- ms-validator: 사이드카 IPC contract test
- lsp-server: protocol test
- vscode-extension: integration/e2e test (vscode-test 기반)
```
