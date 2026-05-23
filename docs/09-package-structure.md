# 09. Package Structure

## Monorepo 권장

패키지 매니저:

```text
pnpm workspace
```

## 구조

```text
packages/
 ├─ sdk/
 │   ├─ src/
 │   │   ├─ index.ts
 │   │   ├─ xlsx.ts
 │   │   ├─ diagnostics.ts
 │   │   ├─ hover.ts
 │   │   ├─ definition.ts
 │   │   └─ serialization.ts
 │   └─ package.json
 │
 ├─ editor-app/
 │   ├─ src/
 │   │   ├─ components/
 │   │   ├─ monaco/
 │   │   ├─ package-explorer/
 │   │   └─ state/
 │   └─ package.json
 │
 ├─ lsp-server/
 │   ├─ src/
 │   │   ├─ server.ts
 │   │   ├─ diagnostics/
 │   │   ├─ completion/
 │   │   ├─ hover/
 │   │   ├─ definition/
 │   │   └─ protocol/
 │   └─ package.json
 │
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
 ├─ llm-tools/
 │   ├─ src/
 │   │   ├─ analysis-api/
 │   │   ├─ patch-api/
 │   │   └─ explainers/
 │   └─ package.json
 │
 └─ test-fixtures/
     ├─ valid/
     ├─ broken-relationships/
     ├─ shared-string-errors/
     └─ formula-references/
```

## 배포 패키지

```text
@ooxml-tools/sdk
  - 기존 프로젝트에 설치하는 기본 SDK
  - browser/Node.js 공통 API
  - ooxml-core와 xlsx-engine을 facade로 감싼다

@ooxml-tools/lsp-server
  - SDK를 LSP protocol로 노출하는 adapter

@ooxml-tools/editor-app
  - SDK와 LSP server를 사용하는 reference application
```

## 의존성 방향

```text
editor-app
  → lsp client
  → sdk

lsp-server
  → sdk

sdk
  → ooxml-core
  → xlsx-engine

xlsx-engine
  → ooxml-core

llm-tools
  → sdk
```

`sdk`는 `ooxml-core`와 `xlsx-engine`을 public facade 뒤에 묶고, `xlsx-engine`은 공통 OPC/XML 기능을 위해 `ooxml-core`에 의존한다.

## 금지할 의존성

```text
ooxml-core → lsp-server
xlsx-engine → lsp-server
sdk → lsp-server
sdk → editor-app
sdk → llm-tools
```

도메인 엔진이 LSP에 의존하면 재사용성이 떨어진다.

SDK가 adapter에 의존하면 기존 프로젝트에 독립 라이브러리로 적용하기 어렵다.

## 테스트 전략

```text
- ooxml-core: unit test 중심
- xlsx-engine: fixture 기반 semantic test
- sdk: public API contract test
- lsp-server: protocol test
- editor-app: integration/e2e test
```
