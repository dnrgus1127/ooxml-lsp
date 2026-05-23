# 01. Product Vision

## 목표

이 프로젝트는 단순 XML 편집기가 아니라 XLSX 내부 OOXML을 이해하는 개발자용 SDK와 편집 도구를 목표로 한다. 핵심 분석 기능은 독립 라이브러리로 제공하고, Monaco/LSP 기반 편집기는 그 SDK를 사용하는 대표 클라이언트로 둔다.

```text
XLSX Package
  → OOXML/XLSX SDK
  → Workbook Semantic Graph
  → OOXML-aware LSP
  → Monaco XML Editor
  → OOXML/XML Part Explorer
  → LLM Analysis API
```

## 주요 사용자

```text
- Office 문서 자동화 개발자
- XLSX 생성/수정 라이브러리 개발자
- 문서 변환 엔진 개발자
- Excel 호환성 문제를 디버깅하는 개발자
- LLM 기반 문서 분석/수정 도구 개발자
- 기존 서비스에 XLSX 구조 분석/검증 기능을 붙이려는 제품 개발자
```

## 핵심 가치

일반 XML 편집기는 다음을 이해하지 못한다.

```text
- sheetId와 worksheet part의 연결
- r:id와 .rels relationship
- sharedStrings index
- cell style index
- formula reference
- table/chart/drawing relationship
```

이 프로젝트는 XLSX를 XML 텍스트가 아니라 `workbook semantic graph`로 해석한다.

## SDK-first 원칙

핵심 기능은 특정 UI나 LSP 서버에 묶이지 않아야 한다.

```text
- npm 패키지로 설치 가능한 TypeScript SDK
- browser와 Node.js 양쪽에서 동작하는 headless API
- 파일 업로드 UI 없이 ArrayBuffer/Uint8Array/stream 입력 지원
- diagnostics, hover context, definition target을 순수 함수 API로 노출
- Monaco, LSP, CLI, LLM 도구는 SDK 위의 adapter로 구현
```

## 장기 비전

```text
Spreadsheet Intelligence Platform
```

장기적으로 다음 기능까지 확장할 수 있다.

```text
- Excel lineage analysis
- formula dependency visualization
- broken workbook repair
- style/refactoring tool
- LLM 기반 XLSX 오류 분석
- LLM 기반 safe patch generation
```
