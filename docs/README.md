# OOXML XLSX-first SDK 및 LSP 편집 도구 설계도

## 프로젝트 목적

OOXML/XLSX 분석 기능을 독립된 라이브러리/SDK로 구현하고, 그 SDK를 사용하는 Monaco Editor 기반 편집 도구를 개발한다. 우선순위는 XLSX이며, 기존 개발 중인 프로젝트에도 쉽게 붙일 수 있도록 headless API, LSP adapter, editor integration을 분리한다.

핵심 목표는 다음과 같다.

```text
- 독립 패키지로 설치 가능한 OOXML/XLSX SDK 제공
- 기존 웹/Node/LLM 도구에서 재사용 가능한 headless 분석 API 제공
- XLSX 패키지 내부 XML 탐색
- Monaco Editor 기반 XML 편집
- LSP 기반 diagnostics / hover / completion / definition 제공
- Workbook Semantic Graph 구축
- 향후 LLM 기반 문서 분석/수정 도구로 확장 가능
```

## 문서 구성

| 문서 | 설명 |
|---|---|
| `01-product-vision.md` | 제품 목표와 장기 비전 |
| `02-architecture-overview.md` | 전체 아키텍처 |
| `03-monaco-lsp-integration.md` | Monaco와 LSP 연동 구조 |
| `04-ooxml-core-engine.md` | OOXML Core Engine 설계 |
| `05-xlsx-semantic-engine.md` | XLSX-first 핵심 엔진 |
| `06-lsp-feature-spec.md` | LSP 기능 명세 |
| `07-mvp-scope.md` | MVP 범위 |
| `08-development-roadmap.md` | 개발 일정 및 단계 |
| `09-package-structure.md` | 모노레포 패키지 구조 |
| `10-llm-integration.md` | LLM 연동 확장 구조 |
| `11-risk-and-decisions.md` | 리스크와 설계 결정 |
| `14-ms-sdk-validator-bridge.md` | MS Open XML SDK validator 브리지 |
| `15-external-lsp-distribution.md` | 외부 Electron 앱용 LSP 배포 전략과 연결 흐름도 |
