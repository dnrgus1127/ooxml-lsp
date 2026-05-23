# 03. Monaco-LSP Integration

## 목표

Monaco Editor에서 XLSX 내부 XML part를 열었을 때 다음 LSP 기능을 제공한다.

```text
- diagnostics
- hover
- completion
- go to definition
- references
```

## 구성

```text
Browser
 ├─ Monaco Editor
 ├─ Package Explorer
 ├─ Virtual Document Manager
 └─ monaco-languageclient
      │
      │ WebSocket JSON-RPC
      ▼
OOXML Language Server
```

## Virtual URI 전략

XLSX 내부 part는 실제 파일 경로가 아니라 virtual URI로 관리한다.

```text
ooxml://workbook/xl/workbook.xml
ooxml://workbook/xl/worksheets/sheet1.xml
ooxml://workbook/xl/sharedStrings.xml
ooxml://workbook/xl/styles.xml
```

## 흐름

```text
1. 사용자가 .xlsx 업로드
2. frontend가 ZIP 해제 또는 backend에 업로드
3. part 목록 생성
4. 사용자가 xl/worksheets/sheet1.xml 선택
5. Monaco model 생성
6. didOpen 전송
7. LSP 서버가 package context 기준으로 분석
8. diagnostics/hover/completion 응답
```

## TypeScript 인터페이스 예시

```ts
type OoxmlUri = `ooxml://${string}/${string}`;

interface VirtualPartModel {
  uri: OoxmlUri;
  path: string;
  languageId: "xml";
  text: string;
  dirty: boolean;
}
```

## Custom LSP Request

LSP 표준 요청만으로는 package 전체 context를 전달하기 어렵다. 따라서 custom request가 필요하다.

```ts
interface PackageLoadedParams {
  packageId: string;
  kind: "xlsx" | "docx" | "pptx";
  parts: Array<{
    path: string;
    contentType: string;
    text?: string;
  }>;
}
```

```ts
connection.onRequest("ooxml/packageLoaded", async (params) => {
  workspace.loadPackage(params);
});
```

## 저장 흐름

```text
1. Monaco text 변경
2. didChange 전송
3. LSP workspace 갱신
4. diagnostics 재계산
5. 사용자가 저장
6. 변경된 part를 ZIP에 반영
7. .xlsx로 다운로드
```
