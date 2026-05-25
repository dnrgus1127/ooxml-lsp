import { strToU8, unzipSync, zipSync } from "fflate";
import { buildMinimalDocx, buildMinimalXlsx } from "./build.js";

// ─── Helpers (package-private) ────────────────────────────────────────────────

function enc(xml: string): Uint8Array {
  return strToU8(xml);
}

function rezip(files: Record<string, Uint8Array>): ArrayBuffer {
  const zipped = zipSync(files, { level: 0 });
  const buf = new ArrayBuffer(zipped.byteLength);
  new Uint8Array(buf).set(zipped);
  return buf;
}

function unzip(buf: ArrayBuffer): Record<string, Uint8Array> {
  return unzipSync(new Uint8Array(buf));
}

// ─── Shared diagnostic metadata shape ────────────────────────────────────────

/** Metadata attached to each fixture so callers can assert without running MS SDK. */
export interface FixtureMeta {
  /** One of the five Phase-C categories from docs/14. */
  readonly category:
    | "xsd-only-violation"
    | "semantic-constraint"
    | "mc-alternate-content"
    | "strict-vs-transitional"
    | "version-specific-element";
  /** Regex pattern the MS SDK diagnostic message is expected to match. */
  readonly expectedMessagePattern: RegExp;
  /** MS SDK error code stub (Sch_* or SemanticConstraint* etc.) */
  readonly expectedCode: string;
  /** Part URI where the violation lives. */
  readonly affectedPartUri: string;
}

// ─── 1. XSD-only violation ────────────────────────────────────────────────────
// w:p in document.xml has a <w:ILLEGAL_CHILD> element that no XSD allows.
// Our engine currently misses element-level XSD violations; MS SDK catches them.

export const xsdOnlyViolationMeta: FixtureMeta = {
  category: "xsd-only-violation",
  expectedMessagePattern: /unexpected|invalid|not allowed/i,
  expectedCode: "Sch_UnexpectedElementContent",
  affectedPartUri: "/word/document.xml",
};

export function buildXsdOnlyViolationDocx(): ArrayBuffer {
  const files = unzip(buildMinimalDocx());

  // <w:ILLEGAL_CHILD> is not in the wordprocessingml schema under <w:p>
  const document = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"
            xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <w:body>
    <w:p>
      <w:ILLEGAL_CHILD w:val="oops"/>
      <w:r><w:t>Hello</w:t></w:r>
    </w:p>
  </w:body>
</w:document>`;

  const result: Record<string, Uint8Array> = { ...files };
  result["word/document.xml"] = enc(document);
  return rezip(result);
}

// Sheet row with r="not-a-number" — XSD expects ST_RowIndex (xsd:unsignedInt).
// MS SDK: type-mismatch error. Our xlsx-engine does not validate attribute types.

export const xsdRowAttrTypeMeta: FixtureMeta = {
  category: "xsd-only-violation",
  expectedMessagePattern: /invalid|type|attribute/i,
  expectedCode: "Sch_AttributeValueDataTypeDetailed",
  affectedPartUri: "/xl/worksheets/sheet1.xml",
};

export function buildXsdRowAttrTypeXlsx(): ArrayBuffer {
  const files = unzip(buildMinimalXlsx());

  // r attribute must be xsd:unsignedInt; "not-a-number" violates the XSD type
  const sheet1 = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <sheetData>
    <row r="not-a-number">
      <c r="A1" t="s"><v>0</v></c>
    </row>
  </sheetData>
</worksheet>`;

  const result: Record<string, Uint8Array> = { ...files };
  result["xl/worksheets/sheet1.xml"] = enc(sheet1);
  return rezip(result);
}

// ─── 2. Semantic constraint ───────────────────────────────────────────────────
// document.xml references w:numId="3" but numbering.xml has no <w:num w:numId="3">.
// Our engine partially catches this; MS SDK's SemanticConstraint catalog is broader.

export const semanticMissingNumIdMeta: FixtureMeta = {
  category: "semantic-constraint",
  expectedMessagePattern: /numId|numbering|referenced.*not.*found|not.*defined/i,
  expectedCode: "SemanticConstraintViolation",
  affectedPartUri: "/word/document.xml",
};

export function buildSemanticMissingNumIdDocx(): ArrayBuffer {
  const files = unzip(buildMinimalDocx());

  // References numId=3; numbering.xml will not contain w:numId="3"
  const document = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"
            xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <w:body>
    <w:p>
      <w:pPr>
        <w:numPr>
          <w:ilvl w:val="0"/>
          <w:numId w:val="3"/>
        </w:numPr>
      </w:pPr>
      <w:r><w:t>Orphan list item</w:t></w:r>
    </w:p>
  </w:body>
</w:document>`;

  // numbering.xml intentionally omits <w:num w:numId="3">
  const numbering = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:numbering xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:abstractNum w:abstractNumId="0">
    <w:lvl w:ilvl="0">
      <w:start w:val="1"/>
      <w:numFmt w:val="bullet"/>
      <w:lvlText w:val="&#x2022;"/>
    </w:lvl>
  </w:abstractNum>
  <w:num w:numId="1">
    <w:abstractNumId w:val="0"/>
  </w:num>
</w:numbering>`;

  const result: Record<string, Uint8Array> = { ...files };
  result["word/document.xml"] = enc(document);
  result["word/numbering.xml"] = enc(numbering);
  return rezip(result);
}

// ─── 3. mc:AlternateContent ───────────────────────────────────────────────────
// Fallback block contains an unknown element — MS SDK ignores it per MC spec.
// libxml / a naive validator would raise a false-positive "unknown element" error.

export const mcAlternateContentMeta: FixtureMeta = {
  category: "mc-alternate-content",
  // MS SDK should produce zero diagnostics for this fixture (MC Fallback exclusion).
  // The pattern here documents what a naive validator would wrongly report.
  expectedMessagePattern: /unknown|unexpected|not.*allowed/i,
  expectedCode: "MC_FallbackShouldBeIgnored",
  affectedPartUri: "/word/document.xml",
};

export function buildMcAlternateContentDocx(): ArrayBuffer {
  const files = unzip(buildMinimalDocx());

  // w14:unknownFuture is a fictional future element inside mc:Fallback.
  // ECMA-376 §15.2.12: processors that understand mc:AlternateContent MUST
  // skip validation of Fallback content — hence zero MS SDK errors expected.
  const document = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"
            xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"
            xmlns:mc="http://schemas.openxmlformats.org/markup-compatibility/2006"
            xmlns:w14="http://schemas.microsoft.com/office/word/2010/wordml"
            mc:Ignorable="w14">
  <w:body>
    <mc:AlternateContent>
      <mc:Choice Requires="w14">
        <w:p><w:r><w:t>Modern rendering</w:t></w:r></w:p>
      </mc:Choice>
      <mc:Fallback>
        <w:p>
          <w14:unknownFutureElement w14:val="ignored-by-sdk"/>
          <w:r><w:t>Fallback rendering</w:t></w:r>
        </w:p>
      </mc:Fallback>
    </mc:AlternateContent>
  </w:body>
</w:document>`;

  const result: Record<string, Uint8Array> = { ...files };
  result["word/document.xml"] = enc(document);
  return rezip(result);
}

// ─── 4. Strict vs Transitional ───────────────────────────────────────────────
// ISO 29500 Strict namespace for wordprocessingml differs from Transitional.
// MS SDK auto-dispatches on xmlns; a Transitional-only validator would reject
// the Strict namespace as unknown.

export const strictTransitionalMeta: FixtureMeta = {
  category: "strict-vs-transitional",
  // Strict document should be valid — MS SDK recognises the Strict namespace.
  // A validator that only knows Transitional would wrongly raise this pattern.
  expectedMessagePattern: /namespace|unknown.*element|unrecognized/i,
  expectedCode: "StrictNamespaceDispatch",
  affectedPartUri: "/word/document.xml",
};

/** Valid ISO 29500 Strict docx. MS SDK accepts it; Transitional-only validators reject it. */
export function buildStrictNamespaceDocx(): ArrayBuffer {
  // ISO 29500 Strict uses purl.oclc.org namespace, not openxmlformats.org
  const contentTypes = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>
  <Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/>
</Types>`;

  const rootRels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>
</Relationships>`;

  // Strict namespace: purl.oclc.org/ooxml/wordprocessingml/main
  const document = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://purl.oclc.org/ooxml/wordprocessingml/main"
            xmlns:r="http://purl.oclc.org/ooxml/officeDocument/relationships">
  <w:body>
    <w:p>
      <w:r><w:t>Strict namespace document</w:t></w:r>
    </w:p>
  </w:body>
</w:document>`;

  const documentRels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>
</Relationships>`;

  // Styles also use Strict namespace
  const styles = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:styles xmlns:w="http://purl.oclc.org/ooxml/wordprocessingml/main">
  <w:style w:type="paragraph" w:default="1" w:styleId="Normal">
    <w:name w:val="Normal"/>
  </w:style>
</w:styles>`;

  const files: Record<string, Uint8Array> = {
    "[Content_Types].xml": enc(contentTypes),
    "_rels/.rels": enc(rootRels),
    "word/document.xml": enc(document),
    "word/_rels/document.xml.rels": enc(documentRels),
    "word/styles.xml": enc(styles),
  };
  return rezip(files);
}

// ─── 5. Version-specific element ─────────────────────────────────────────────
// Office 2016+ DrawingML SVG extension (<asvg:svgBlip>) is valid under
// FileFormatVersion.Microsoft365 but violates under Office2013.
// MS SDK reports a version violation when the mode is set to Office2013.

export const versionSpecificSvgMeta: FixtureMeta = {
  category: "version-specific-element",
  // Under Office2013 mode MS SDK raises a version-constraint diagnostic.
  expectedMessagePattern: /version|not.*supported|Office 2013|asvg|svg/i,
  expectedCode: "VersionConstraintViolation",
  affectedPartUri: "/ppt/slides/slide1.xml",
};

export function buildVersionSpecificSvgPptx(): ArrayBuffer {
  // Minimal PPTX with an <asvg:svgBlip> — an Office 2016+ DrawingML SVG element.
  const contentTypes = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/ppt/presentation.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.presentation.main+xml"/>
  <Override PartName="/ppt/slides/slide1.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slide+xml"/>
  <Override PartName="/ppt/slideLayouts/slideLayout1.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slideLayout+xml"/>
  <Override PartName="/ppt/slideMasters/slideMaster1.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slideMaster+xml"/>
  <Override PartName="/ppt/theme/theme1.xml" ContentType="application/vnd.openxmlformats-officedocument.theme+xml"/>
</Types>`;

  const rootRels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="ppt/presentation.xml"/>
</Relationships>`;

  const presentation = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<p:presentation xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main"
                xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <p:sldMasterIdLst><p:sldMasterId id="2147483648" r:id="rId1"/></p:sldMasterIdLst>
  <p:sldIdLst><p:sldId id="256" r:id="rId2"/></p:sldIdLst>
  <p:sldSz cx="9144000" cy="6858000"/>
  <p:notesSz cx="6858000" cy="9144000"/>
</p:presentation>`;

  const presentationRels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideMaster" Target="slideMasters/slideMaster1.xml"/>
  <Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slide" Target="slides/slide1.xml"/>
</Relationships>`;

  // slide1 contains asvg:svgBlip — Office 2016+ DrawingML SVG extension (ECMA-376 4th ed.)
  const slide1 = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<p:sld xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main"
       xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"
       xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"
       xmlns:asvg="http://schemas.microsoft.com/office/drawing/2016/SVG/main"
       xmlns:mc="http://schemas.openxmlformats.org/markup-compatibility/2006"
       mc:Ignorable="asvg">
  <p:cSld>
    <p:spTree>
      <p:sp>
        <p:nvSpPr><p:cNvPr id="2" name="SVG Shape"/><p:cNvSpPr/><p:nvPr/></p:nvSpPr>
        <p:spPr>
          <a:blipFill>
            <a:blip r:embed="rId1">
              <a:extLst>
                <a:ext uri="{96DAC541-7B7A-43D3-8B79-37D633B846F1}">
                  <asvg:svgBlip r:embed="rId2"/>
                </a:ext>
              </a:extLst>
            </a:blip>
          </a:blipFill>
        </p:spPr>
      </p:sp>
    </p:spTree>
  </p:cSld>
</p:sld>`;

  const slide1Rels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideLayout" Target="../slideLayouts/slideLayout1.xml"/>
</Relationships>`;

  const slideLayout1 = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<p:sldLayout xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main"
             xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <p:cSld name="Blank"><p:spTree/></p:cSld>
</p:sldLayout>`;

  const slideLayout1Rels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideMaster" Target="../slideMasters/slideMaster1.xml"/>
</Relationships>`;

  const slideMaster1 = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<p:sldMaster xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main"
             xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <p:cSld><p:spTree/></p:cSld>
  <p:sldLayoutIdLst><p:sldLayoutId id="2147483649" r:id="rId1"/></p:sldLayoutIdLst>
</p:sldMaster>`;

  const slideMaster1Rels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideLayout" Target="../slideLayouts/slideLayout1.xml"/>
  <Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/theme" Target="../theme/theme1.xml"/>
</Relationships>`;

  const theme1 = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<a:theme xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" name="Office Theme">
  <a:themeElements>
    <a:clrScheme name="Office">
      <a:dk1><a:sysClr lastClr="000000" val="windowText"/></a:dk1>
      <a:lt1><a:sysClr lastClr="ffffff" val="window"/></a:lt1>
      <a:dk2><a:srgbClr val="44546A"/></a:dk2>
      <a:lt2><a:srgbClr val="E7E6E6"/></a:lt2>
      <a:accent1><a:srgbClr val="4472C4"/></a:accent1>
      <a:accent2><a:srgbClr val="ED7D31"/></a:accent2>
      <a:accent3><a:srgbClr val="A9D18E"/></a:accent3>
      <a:accent4><a:srgbClr val="FFC000"/></a:accent4>
      <a:accent5><a:srgbClr val="5A96C8"/></a:accent5>
      <a:accent6><a:srgbClr val="70AD47"/></a:accent6>
      <a:hlink><a:srgbClr val="0563C1"/></a:hlink>
      <a:folHlink><a:srgbClr val="954F72"/></a:folHlink>
    </a:clrScheme>
    <a:fontScheme name="Office">
      <a:majorFont><a:latin typeface="Calibri Light"/></a:majorFont>
      <a:minorFont><a:latin typeface="Calibri"/></a:minorFont>
    </a:fontScheme>
    <a:fmtScheme name="Office">
      <a:fillStyleLst><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:fillStyleLst>
      <a:lnStyleLst><a:ln w="6350"><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:ln></a:lnStyleLst>
      <a:effectStyleLst><a:effectStyle><a:effectLst/></a:effectStyle></a:effectStyleLst>
      <a:bgFillStyleLst><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:bgFillStyleLst>
    </a:fmtScheme>
  </a:themeElements>
</a:theme>`;

  const files: Record<string, Uint8Array> = {
    "[Content_Types].xml": enc(contentTypes),
    "_rels/.rels": enc(rootRels),
    "ppt/presentation.xml": enc(presentation),
    "ppt/_rels/presentation.xml.rels": enc(presentationRels),
    "ppt/slides/slide1.xml": enc(slide1),
    "ppt/slides/_rels/slide1.xml.rels": enc(slide1Rels),
    "ppt/slideLayouts/slideLayout1.xml": enc(slideLayout1),
    "ppt/slideLayouts/_rels/slideLayout1.xml.rels": enc(slideLayout1Rels),
    "ppt/slideMasters/slideMaster1.xml": enc(slideMaster1),
    "ppt/slideMasters/_rels/slideMaster1.xml.rels": enc(slideMaster1Rels),
    "ppt/theme/theme1.xml": enc(theme1),
  };
  return rezip(files);
}
