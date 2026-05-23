# 11. Risks and Architectural Decisions

## 주요 리스크

### 1. XLSX 복잡도

XLSX는 단순 XML 문서가 아니다.

```text
- formulas
- styles
- shared strings
- relationship graph
- tables
- charts
- drawings
- calc chain
```

대응:

```text
MVP에서 formula evaluation, chart rendering, pivot table은 제외한다.
```

## 2. Full XSD Validation 난이도

OOXML XSD는 크고 복잡하다.

대응:

```text
초기에는 semantic validation 중심으로 구현한다.
후기 단계에서 Open XML SDK validator bridge를 추가한다.
```

## 3. 대형 XLSX 성능

대형 workbook은 sharedStrings, worksheets가 매우 클 수 있다.

대응:

```text
- lazy parsing
- part-level indexing
- incremental diagnostics
- worker thread 사용 검토
```

## 4. Monaco와 LSP 동기화 복잡도

virtual URI와 package context를 관리해야 한다.

대응:

```text
custom request로 packageLoaded/updatePart 이벤트를 정의한다.
```

## 5. Formula Parser 범위 폭발

Excel formula grammar는 매우 넓다.

대응:

```text
MVP에서는 range extraction만 목표로 한다.
계산/evaluation은 하지 않는다.
```

## 핵심 설계 결정

### 결정 1. XLSX-first

이유:

```text
- LLM 활용 가치가 높다
- semantic graph 가치가 크다
- spreadsheet debugging 수요가 명확하다
```

### 결정 2. Core Engine 분리

이유:

```text
- LSP, LLM, CLI, repair engine에서 재사용 가능
```

### 결정 3. Full validation보다 relationship/semantic validation 우선

이유:

```text
실사용 오류 대부분은 broken relationship, missing part, invalid index, formula reference에서 발생한다.
```

### 결정 4. Formula evaluation 제외

이유:

```text
계산 엔진은 별도 프로젝트 수준의 복잡도를 가진다.
```

## 추천 우선순위

```text
1. Package Explorer
2. Relationship Graph
3. Shared String Hover
4. Style Hover
5. Formula Reference Hover
6. r:id Definition
7. Diagnostics
8. Save/Repackage
```
