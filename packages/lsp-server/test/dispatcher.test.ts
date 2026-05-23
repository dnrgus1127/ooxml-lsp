import { describe, it, expect } from "vitest";
import {
  getKindForVirtualUri,
  parsePackageIdAndPath,
  virtualUriFor,
} from "../src/dispatcher.js";

describe("getKindForVirtualUri", () => {
  it("returns xlsx for ooxml-xlsx:// scheme", () => {
    expect(getKindForVirtualUri("ooxml-xlsx://pkg-id/xl/workbook.xml")).toBe("xlsx");
  });

  it("returns docx for ooxml-docx:// scheme", () => {
    expect(getKindForVirtualUri("ooxml-docx://pkg-id/word/document.xml")).toBe("docx");
  });

  it("returns pptx for ooxml-pptx:// scheme", () => {
    expect(getKindForVirtualUri("ooxml-pptx://pkg-id/ppt/presentation.xml")).toBe("pptx");
  });

  it("returns undefined for unknown scheme", () => {
    expect(getKindForVirtualUri("file:///some/file.xlsx")).toBeUndefined();
    expect(getKindForVirtualUri("ooxml-csv://pkg-id/data.csv")).toBeUndefined();
    expect(getKindForVirtualUri("")).toBeUndefined();
  });
});

describe("parsePackageIdAndPath", () => {
  it("parses packageId and partPath from xlsx URI", () => {
    const result = parsePackageIdAndPath(
      "ooxml-xlsx://my-package/xl/workbook.xml",
    );
    expect(result.packageId).toBe("my-package");
    expect(result.partPath).toBe("xl/workbook.xml");
  });

  it("parses nested partPath correctly", () => {
    const result = parsePackageIdAndPath(
      "ooxml-docx://doc-42/word/media/image1.png",
    );
    expect(result.packageId).toBe("doc-42");
    expect(result.partPath).toBe("word/media/image1.png");
  });

  it("throws on invalid URI", () => {
    expect(() => parsePackageIdAndPath("file:///invalid")).toThrow();
  });
});

describe("virtualUriFor", () => {
  it("builds correct xlsx virtual URI", () => {
    expect(virtualUriFor("xlsx", "pkg-1", "xl/workbook.xml")).toBe(
      "ooxml-xlsx://pkg-1/xl/workbook.xml",
    );
  });

  it("round-trips through parsePackageIdAndPath", () => {
    const uri = virtualUriFor("pptx", "pres-abc", "ppt/slides/slide1.xml");
    const { packageId, partPath } = parsePackageIdAndPath(uri);
    expect(packageId).toBe("pres-abc");
    expect(partPath).toBe("ppt/slides/slide1.xml");
  });
});
