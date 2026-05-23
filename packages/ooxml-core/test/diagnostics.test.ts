import { describe, expect, it } from "vitest";
import {
  DIAG_CODES,
  DiagnosticSeverity,
  createDiagnostic,
} from "../src/index.js";

describe("createDiagnostic", () => {
  it("creates a diagnostic with required fields populated", () => {
    const diag = createDiagnostic({
      severity: DiagnosticSeverity.error,
      code: "OXML001",
      message: "test message",
      source: "ooxml-core",
    });
    expect(diag.severity).toBe(DiagnosticSeverity.error);
    expect(diag.code).toBe("OXML001");
    expect(diag.message).toBe("test message");
    expect(diag.source).toBe("ooxml-core");
  });

  it("sets default source to 'ooxml-core' when not provided", () => {
    const diag = createDiagnostic({
      severity: DiagnosticSeverity.warning,
      code: "OXML002",
      message: "warn",
    });
    expect(diag.source).toBe("ooxml-core");
  });

  it("passes through optional partPath", () => {
    const diag = createDiagnostic({
      severity: DiagnosticSeverity.info,
      code: "OXML003",
      message: "info",
      partPath: "/xl/workbook.xml",
    });
    expect(diag.partPath).toBe("/xl/workbook.xml");
  });

  it("passes through optional range", () => {
    const range = { start: { line: 1, character: 0 }, end: { line: 1, character: 10 } };
    const diag = createDiagnostic({
      severity: DiagnosticSeverity.hint,
      code: "OXML004",
      message: "hint",
      range,
    });
    expect(diag.range).toEqual(range);
  });
});

describe("DIAG_CODES", () => {
  it("exports known diagnostic code constants", () => {
    expect(DIAG_CODES.MISSING_REL_TARGET).toBeDefined();
    expect(DIAG_CODES.UNKNOWN_CONTENT_TYPE).toBeDefined();
    expect(DIAG_CODES.BROKEN_STYLE_REF).toBeDefined();
    expect(DIAG_CODES.BROKEN_LAYOUT_REF).toBeDefined();
    expect(typeof DIAG_CODES.MISSING_REL_TARGET).toBe("string");
  });

  it("all codes are unique strings", () => {
    const values = Object.values(DIAG_CODES);
    const unique = new Set(values);
    expect(unique.size).toBe(values.length);
  });
});
