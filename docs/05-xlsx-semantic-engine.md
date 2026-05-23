# 05. XLSX Semantic Engine

## 목표

XLSX를 단순 XML 묶음이 아니라 workbook semantic graph로 해석한다.

```text
XLSX Package
  → Workbook Graph
  → Worksheet Graph
  → Formula Dependency Graph
  → Style Index
  → Shared String Index
```

XLSX Semantic Engine은 편집기 내부 전용 모듈이 아니라 SDK public API의 핵심 기능이다. 기존 서비스, 변환 파이프라인, 검증 배치 작업, LLM 도구에서 UI 없이 사용할 수 있어야 한다.

## 지원 대상 part

MVP 기준:

```text
xl/workbook.xml
xl/_rels/workbook.xml.rels
xl/worksheets/*.xml
xl/worksheets/_rels/*.xml.rels
xl/sharedStrings.xml
xl/styles.xml
xl/tables/*.xml
xl/drawings/*.xml
xl/charts/*.xml
```

## WorkbookGraph

```ts
interface WorkbookGraph {
  sheets: Map<string, WorksheetInfo>;
  sheetsByName: Map<string, WorksheetInfo>;
  sharedStrings: SharedStringIndex;
  styles: StyleIndex;
  formulas: FormulaDependencyGraph;
  tables: TableIndex;
  drawings: DrawingIndex;
  charts: ChartIndex;
  relationships: RelationshipGraph;
}
```

## WorksheetInfo

```ts
interface WorksheetInfo {
  sheetId: string;
  name: string;
  relationshipId: string;
  partPath: string;
  dimension?: string;
  cells: Map<string, CellInfo>;
}
```

## CellInfo

```ts
interface CellInfo {
  address: string;
  type?: "s" | "str" | "inlineStr" | "b" | "n" | "e";
  styleIndex?: number;
  value?: string;
  formula?: string;
  sharedStringValue?: string;
  references?: FormulaReference[];
}
```

## SharedStringIndex

```ts
interface SharedStringIndex {
  items: string[];
  get(index: number): string | undefined;
}
```

예:

```xml
<c r="A1" t="s">
  <v>3</v>
</c>
```

hover 결과:

```text
sharedStrings[3] = "Revenue"
```

## StyleIndex

```ts
interface StyleIndex {
  cellXfs: CellFormat[];
  fonts: FontInfo[];
  fills: FillInfo[];
  borders: BorderInfo[];
  numFmts: Map<number, NumFormatInfo>;
}
```

## Formula Reference Extractor

MVP에서는 formula evaluation을 하지 않는다.

대신 다음만 추출한다.

```text
- A1
- A1:B10
- Sheet1!A1
- Sheet1!A1:B10
- 'Monthly Sales'!A1:B20
- defined names
```

```ts
interface FormulaReference {
  type: "cell" | "range" | "definedName";
  sheetName?: string;
  start?: string;
  end?: string;
  name?: string;
}
```

## 제외 범위

MVP에서는 다음을 제외한다.

```text
- formula calculation
- volatile function semantics
- pivot table
- macro/VBA
- external workbook links
- chart rendering
- conditional formatting deep semantics
```

## Headless SDK API

```ts
import { loadWorkbook, analyzeWorkbook, updateWorkbookPart } from "@ooxml-tools/sdk/xlsx";

const workbook = await loadWorkbook(bytes);
const graph = analyzeWorkbook(workbook);
const diagnostics = graph.diagnostics;

const updated = updateWorkbookPart(workbook, "xl/worksheets/sheet1.xml", xmlText);
```

API 설계 기준:

```text
- workbook graph 조회 API와 XML part 수정 API를 분리
- hover/completion/definition에 필요한 context를 LSP 타입 없이 반환
- diagnostics는 LSP Diagnostic이 아니라 SDK Diagnostic 모델로 먼저 표현
- LSP adapter에서 SDK Diagnostic을 LSP Diagnostic으로 변환
- 대용량 workbook을 위해 incremental re-analysis 진입점을 둠
```
