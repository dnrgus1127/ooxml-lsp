# 06. LSP Feature Specification

## Diagnostics

### 공통 XML Diagnostics

```text
- malformed XML
- unknown namespace
- invalid prefix
- invalid attribute syntax
```

### OOXML Package Diagnostics

```text
- missing relationship target
- unresolved r:id
- duplicate relationship id
- missing content type
```

### XLSX Diagnostics

```text
- workbook.xml의 sheet r:id가 relationship에 없음
- sheet target part가 없음
- worksheet dimension과 실제 cell 범위 불일치
- shared string index out of range
- style index out of range
- invalid cell reference
- duplicated defined name
```

## Hover

### shared string hover

```xml
<c r="A1" t="s">
  <v>3</v>
</c>
```

결과:

```text
sharedStrings[3] = "Revenue"
```

### style hover

```xml
<c r="A1" s="5">
```

결과:

```text
style[5]
- numFmt: yyyy-mm-dd
- font: Calibri 11
- fill: none
```

### formula hover

```xml
<f>SUM(Sheet1!A1:B10)</f>
```

결과:

```text
References:
- Sheet1!A1:B10
```

## Completion

### workbook.xml

```text
- sheet names
- relationship ids
- known attributes
```

### worksheet.xml

```text
- allowed child elements
- cell reference format
- style indexes
- shared string indexes
- defined names
```

## Go to Definition

```text
r:id        -> corresponding .rels Relationship
sheet name  -> worksheet part
style index -> styles.xml cellXfs[index]
shared string index -> sharedStrings.xml si[index]
defined name -> workbook.xml definedName
```

## References

```text
- 특정 shared string 사용처
- 특정 style index 사용처
- 특정 sheet 참조 formula
- 특정 defined name 사용처
```

## Code Action

MVP에서는 제한적으로 제공한다.

```text
- missing relationship target diagnostic에 대해 관련 .rels 위치 안내
- unknown namespace에 대해 namespace 선언 추가 제안
- shared string index out of range에 대해 가능한 index 범위 안내
```
