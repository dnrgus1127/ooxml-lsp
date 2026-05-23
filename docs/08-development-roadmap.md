# 08. Development Roadmap

## 전제

기준은 숙련 TypeScript 개발자 1명이다.

## 총 예상 기간

```text
XLSX-first SDK + editor MVP: 5~7개월
제품 안정화 포함: 7~9개월
```

## Phase 0. Technical Spike

기간:

```text
1~2주
```

목표:

```text
- Monaco + monaco-languageclient POC
- vscode-languageserver POC
- fflate 기반 xlsx unzip POC
- virtual URI 설계 검증
- SDK public API shape 검증
```

산출물:

```text
- worksheet.xml을 Monaco에 표시
- LSP diagnostics 하나 표시
- SDK에서 loadWorkbook(bytes) 호출 후 part 목록 반환
```

## Phase 1. SDK Foundation

기간:

```text
3~4주
```

작업:

```text
- pnpm workspace 및 package export 설계
- @ooxml-tools/sdk public facade
- browser/Node.js 공통 build 설정
- SDK Diagnostic 모델
- load/save/analyze API skeleton
- fixture 기반 SDK contract test
```

## Phase 2. Editor Shell

기간:

```text
3~4주
```

작업:

```text
- React/Vite 앱 구성
- Monaco Editor integration
- package explorer
- xlsx upload
- XML part open/edit
- save/download flow
```

## Phase 3. OOXML Core Engine

기간:

```text
4~5주
```

작업:

```text
- OPC package model
- content type resolver
- relationship parser
- relationship graph
- XML parser/AST
- core diagnostics
```

## Phase 4. XLSX Semantic Engine

기간:

```text
6~8주
```

작업:

```text
- workbook graph
- worksheet index
- shared string index
- style index
- formula reference extractor
- defined name index
```

## Phase 5. LSP Features

기간:

```text
5~7주
```

작업:

```text
- diagnostics provider
- hover provider
- completion provider
- definition provider
- reference provider MVP
```

## Phase 6. Hardening

기간:

```text
3~4주
```

작업:

```text
- large workbook performance
- incremental update
- parser error recovery
- test fixtures
- SDK packaging
- UX polish
```

## MVP 완료 예상

현실적인 MVP 완료 시점:

```text
5~7개월
```

기능 안정화와 내부 사용 가능 수준:

```text
7~9개월
```

## 후속 확장 예상

```text
PPTX support: +2~3개월
DOCX support: +2개월
LLM tool adapter: +1~2개월
Open XML SDK validator bridge: +1개월
CLI package: +2~3주
```
