# 04. OOXML Core Engine

## 역할

OOXML Core Engine은 DOCX/PPTX/XLSX 공통 기반이다.

```text
- ZIP/OPC package 읽기
- [Content_Types].xml 해석
- .rels relationship 해석
- XML part parsing
- part graph 생성
- namespace 처리
```

Core Engine은 독립 SDK의 내부 기반 모듈이다. React, Monaco, LSP, WebSocket에 의존하지 않고 browser와 Node.js에서 모두 사용할 수 있어야 한다.

## 핵심 모델

```ts
type PackageKind = "docx" | "pptx" | "xlsx";

interface OoxmlPackage {
  id: string;
  kind: PackageKind;
  parts: Map<string, OoxmlPart>;
  relationships: RelationshipGraph;
  contentTypes: ContentTypeMap;
}

interface OoxmlPart {
  path: string;
  contentType: string;
  text?: string;
  ast?: XmlDocument;
  dirty: boolean;
}
```

## Relationship

```ts
interface Relationship {
  sourcePart: string;
  id: string;
  type: string;
  target: string;
  targetMode?: "Internal" | "External";
  resolvedTarget?: string;
}
```

## Relationship Resolution

예:

```xml
<Relationship
  Id="rId1"
  Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet"
  Target="worksheets/sheet1.xml"/>
```

`xl/workbook.xml` 기준이면 target은 다음으로 resolve된다.

```text
xl/worksheets/sheet1.xml
```

## Core Diagnostics

```text
- missing relationship target
- duplicate relationship id
- invalid target path
- missing content type
- unknown XML namespace
- malformed XML
```

## Core Engine API

```ts
interface OoxmlCoreEngine {
  loadPackage(input: ArrayBuffer): Promise<OoxmlPackage>;
  getPart(path: string): OoxmlPart | undefined;
  updatePart(path: string, text: string): void;
  resolveRelationship(sourcePart: string, relationshipId: string): Relationship | undefined;
  getRelationships(sourcePart: string): Relationship[];
  validatePackage(): Diagnostic[];
}
```

## SDK Export 요구사항

Core 기능은 기존 프로젝트에서 직접 가져다 쓸 수 있는 안정 API로 노출한다.

```ts
import { loadOoxmlPackage, validateOoxmlPackage } from "@ooxml-tools/sdk";

const pkg = await loadOoxmlPackage(bytes);
const diagnostics = validateOoxmlPackage(pkg);
```

공개 API는 다음 제약을 따른다.

```text
- DOM File 객체에 고정하지 않고 ArrayBuffer/Uint8Array 입력을 우선 지원
- Node.js 전용 fs API를 public API에 강제하지 않음
- 분석 결과는 JSON 직렬화 가능한 plain object 중심으로 반환
- internal AST 구현 세부사항은 public contract로 노출하지 않음
- breaking change가 필요한 타입은 experimental namespace로 격리
```

## 구현 라이브러리 후보

```text
- ZIP: fflate
- XML parser: saxes 또는 @xml-tools/parser
- LSP: vscode-languageserver
```
