# 02. Architecture Overview

## 전체 구조

```text
┌────────────────────────────────────────────┐
│ Client Adapters                            │
│                                            │
│  ├─ Monaco Editor App                      │
│  ├─ OOXML Language Server                  │
│  ├─ CLI / batch validator                  │
│  └─ LLM tool adapter                       │
└────────────┬───────────────────────────────┘
             │ TypeScript SDK API
             ▼
┌────────────────────────────────────────────┐
│ OOXML/XLSX SDK                             │
│                                            │
│  ├─ Public API Facade                      │
│  ├─ Diagnostics API                        │
│  ├─ Hover / Definition Context API         │
│  ├─ Package Mutation API                   │
│  └─ Serialization API                      │
└────────────┬───────────────────────────────┘
             │
             ▼
┌────────────────────────────────────────────┐
│ OOXML Core Engine                          │
│                                            │
│  ├─ OPC Package Reader                     │
│  ├─ Relationship Resolver                  │
│  ├─ XML Parser / AST                       │
│  ├─ Content Types Resolver                 │
│  └─ Part Graph                             │
└────────────┬───────────────────────────────┘
             │
             ▼
┌────────────────────────────────────────────┐
│ XLSX Semantic Engine                       │
│                                            │
│  ├─ Workbook Graph                         │
│  ├─ Worksheet Index                        │
│  ├─ Shared String Index                    │
│  ├─ Style Index                            │
│  ├─ Formula Reference Extractor            │
│  ├─ Table Index                            │
│  └─ Drawing / Chart Index                  │
└────────────────────────────────────────────┘
```

## 설계 원칙

### 1. LSP 서버에 도메인 로직을 몰아넣지 않는다

LSP는 adapter 계층이다. 핵심 도메인 로직은 `ooxml-core`와 `xlsx-engine`에 위치하고, LSP 서버는 SDK public API를 호출해야 한다.

```text
LSP Adapter
  → OOXML/XLSX SDK
  → OOXML Core Engine / XLSX Semantic Engine
```

### 2. SDK를 일급 산출물로 설계한다

기존 개발 중인 프로젝트에 쉽게 적용할 수 있도록 core 기능은 headless SDK로 먼저 제공한다.

```text
Application code
  → @ooxml-tools/sdk
  → loadWorkbook / validate / inspect / updatePart / save
```

SDK는 DOM, React, Monaco, WebSocket, LSP 프로토콜에 직접 의존하지 않는다. UI와 프로토콜은 adapter에서만 다룬다.

### 3. Monaco는 UI 역할만 한다

Monaco는 OOXML을 직접 이해하지 않는다.

```text
Monaco Editor
  - 텍스트 표시
  - 커서 위치 전달
  - diagnostics 표시
  - completion 표시
```

OOXML 분석은 SDK 또는 SDK를 감싼 LSP 서버가 수행한다.

### 4. XLSX는 단일 XML 파일이 아니라 package graph다

XLSX는 ZIP 기반 OPC 패키지다.

```text
xl/workbook.xml
xl/worksheets/sheet1.xml
xl/sharedStrings.xml
xl/styles.xml
xl/_rels/workbook.xml.rels
xl/worksheets/_rels/sheet1.xml.rels
```

따라서 단일 XML AST가 아니라 전체 package graph가 필요하다.
