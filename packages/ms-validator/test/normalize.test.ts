import { describe, it, expect } from "vitest";
import { DiagnosticSeverity } from "@ooxml-tools/ooxml-core";
import { normalizeError } from "../src/normalize.js";
import type { MsValidationErrorInfo } from "../src/protocol.js";

describe("normalizeError", () => {
  it("maps error severity", () => {
    const info: MsValidationErrorInfo = {
      severity: "error",
      code: "Sch_UnexpectedElementContent",
      message: "Unexpected element",
      partUri: "/word/document.xml",
    };
    const diag = normalizeError(info);
    expect(diag.severity).toBe(DiagnosticSeverity.error);
  });

  it("maps warning severity", () => {
    const info: MsValidationErrorInfo = {
      severity: "warning",
      code: "Sch_SomeWarning",
      message: "Some warning",
      partUri: "/xl/workbook.xml",
    };
    const diag = normalizeError(info);
    expect(diag.severity).toBe(DiagnosticSeverity.warning);
  });

  it("strips leading slash from partUri", () => {
    const info: MsValidationErrorInfo = {
      severity: "error",
      code: "CODE",
      message: "msg",
      partUri: "/word/document.xml",
    };
    const diag = normalizeError(info);
    expect(diag.partPath).toBe("word/document.xml");
  });

  it("sets source to ms-validator", () => {
    const info: MsValidationErrorInfo = {
      severity: "error",
      code: "CODE",
      message: "msg",
      partUri: "/word/document.xml",
    };
    const diag = normalizeError(info);
    expect(diag.source).toBe("ms-validator");
  });

  it("converts 1-based line/column to 0-based", () => {
    const info: MsValidationErrorInfo = {
      severity: "error",
      code: "CODE",
      message: "msg",
      partUri: "/word/document.xml",
      line: 42,
      column: 5,
    };
    const diag = normalizeError(info);
    expect(diag.range?.start.line).toBe(41);
    expect(diag.range?.start.character).toBe(4);
  });

  it("omits range when line/column absent", () => {
    const info: MsValidationErrorInfo = {
      severity: "error",
      code: "CODE",
      message: "msg",
      partUri: "/word/document.xml",
    };
    const diag = normalizeError(info);
    expect(diag.range).toBeUndefined();
  });

  it("preserves code verbatim", () => {
    const info: MsValidationErrorInfo = {
      severity: "error",
      code: "Sch_UnexpectedElementContent",
      message: "msg",
      partUri: "/ppt/slides/slide1.xml",
    };
    const diag = normalizeError(info);
    expect(diag.code).toBe("Sch_UnexpectedElementContent");
  });
});
