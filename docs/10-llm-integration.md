# 10. LLM Integration

## 목표

LSP 완성 후 같은 semantic engine을 LLM 분석 도구로 재사용한다.

LLM이 OOXML을 직접 전체 읽는 대신, 구조화된 API를 통해 필요한 정보를 조회하게 한다.

## 구조

```text
LLM
 │
 │ tool call
 ▼
LLM Tool Adapter
 │
 ├─ getWorkbookSummary
 ├─ getDiagnostics
 ├─ getCellInfo
 ├─ getFormulaReferences
 ├─ getBrokenRelationships
 ├─ proposePatch
 └─ validatePatch
 │
 ▼
XLSX Semantic Engine
```

## LLM에 LSP가 유용한 이유

LLM 단독으로 XLSX XML을 분석하면 다음 문제가 있다.

```text
- 컨텍스트가 너무 큼
- relationship 추적이 어렵다
- sharedStrings index 의미를 놓친다
- formula dependency를 안정적으로 추출하기 어렵다
- 유효하지 않은 XML 패치를 생성할 가능성이 높다
```

Semantic Engine을 사용하면 다음이 가능하다.

```text
- 필요한 part만 탐색
- 참조 관계를 정확히 resolve
- diagnostics 기반 원인 설명
- safe patch generation
- patch 적용 전 validation
```

## Analysis API 예시

```ts
interface XlsxAnalysisApi {
  getWorkbookSummary(): WorkbookSummary;
  getDiagnostics(): Diagnostic[];
  getSheetInfo(sheetName: string): WorksheetInfo;
  getCellInfo(sheetName: string, address: string): CellInfo | undefined;
  getFormulaReferences(sheetName: string, address: string): FormulaReference[];
  getBrokenRelationships(): RelationshipDiagnostic[];
  proposeFix(diagnosticId: string): OoxmlPatch[];
  validatePatch(patch: OoxmlPatch): PatchValidationResult;
}
```

## 사용 예시

질문:

```text
이 xlsx에서 차트가 깨지는 이유 분석해줘
```

분석 흐름:

```text
1. workbook graph 조회
2. worksheet drawing relationship 조회
3. drawing part에서 chart relationship 조회
4. chart part 존재 여부 확인
5. chart series가 참조하는 range 확인
6. diagnostics와 함께 설명 생성
```

## Patch Safety

LLM이 직접 ZIP/XML을 수정하지 않는다.

```text
LLM
  → propose patch
  → semantic engine validates patch
  → patch applied by controlled writer
```

## 장기 기능

```text
- formula impact analysis
- workbook repair assistant
- style cleanup assistant
- missing relationship repair
- invalid shared string repair
- chart data source analysis
```
