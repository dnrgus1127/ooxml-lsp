# 07. MVP Scope

## MVP 목표

XLSX 내부 XML을 분석/수정할 수 있는 독립 SDK를 먼저 만들고, 그 SDK를 사용해 Monaco Editor와 LSP 기반 분석 기능을 제공한다.

MVP는 Excel 렌더러가 아니다. 목표는 기존 프로젝트에도 붙일 수 있는 XLSX semantic SDK와 이를 검증하는 개발/디버깅용 XML editor다.

## 포함 범위

### SDK

```text
- npm package로 설치 가능한 @ooxml-tools/sdk
- browser/Node.js 공통 headless API
- ArrayBuffer/Uint8Array 기반 .xlsx load/save
- workbook graph 조회
- XML part 조회/수정
- SDK Diagnostic 모델
- hover/definition context 조회용 순수 API
```

### Editor

```text
- .xlsx 업로드
- package explorer
- XML part open/edit
- dirty state 표시
- 변경된 part 저장
- .xlsx 재패키징 다운로드
```

### LSP

```text
- diagnostics
- hover
- completion
- go to definition
```

### OOXML Core

```text
- ZIP/OPC parsing
- [Content_Types].xml parsing
- .rels parsing
- relationship target resolution
- XML AST parsing
```

### XLSX Engine

```text
- workbook.xml index
- worksheet index
- sharedStrings index
- styles index
- formula reference extraction
- relationship graph
```

## 제외 범위

```text
- Excel visual rendering
- formula calculation
- chart rendering
- pivot table
- VBA/macro
- collaboration
- real-time multi-user editing
- full OOXML XSD validation
- DOCX/PPTX support
```

## MVP Acceptance Criteria

```text
1. 기존 TypeScript 프로젝트에서 @ooxml-tools/sdk를 설치해 .xlsx를 load/analyze/save할 수 있다.
2. SDK만 사용해 workbook graph와 part 목록을 조회할 수 있다.
3. SDK diagnostics를 LSP 없이 실행할 수 있다.
4. 사용자가 .xlsx 파일을 업로드할 수 있다.
5. 내부 XML part 목록을 볼 수 있다.
6. worksheet XML을 Monaco에서 편집할 수 있다.
7. broken r:id에 diagnostics가 표시된다.
8. shared string cell에 hover하면 실제 문자열을 볼 수 있다.
9. style index에 hover하면 style 요약을 볼 수 있다.
10. formula에 hover하면 참조 range를 볼 수 있다.
11. workbook.xml의 sheet r:id에서 worksheet part로 이동할 수 있다.
12. 수정된 XML part를 다시 .xlsx로 저장할 수 있다.
```

## MVP 이후 확장

```text
- table/charts/drawing graph 확장
- formula dependency visualization
- LLM analysis API
- Open XML SDK validator sidecar
- DOCX/PPTX support
```
