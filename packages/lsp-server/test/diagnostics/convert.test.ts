import { describe, it, expect } from "vitest";
import { DiagnosticSeverity as LspSeverity } from "vscode-languageserver/node.js";
import { DiagnosticSeverity as SdkSeverity } from "@ooxml-tools/sdk";
import type { Diagnostic as SdkDiagnostic } from "@ooxml-tools/sdk";
import { toLspDiagnostic } from "../../src/diagnostics/convert.js";

function mkDiag(
  severity: SdkSeverity,
  range?: SdkDiagnostic["range"],
): SdkDiagnostic {
  return {
    severity,
    code: "OXML001",
    message: "Test diagnostic",
    source: "xlsx-engine",
    ...(range !== undefined && { range }),
  };
}

describe("toLspDiagnostic — severity mapping", () => {
  it("maps error (1) → LSP Error (1)", () => {
    const lsp = toLspDiagnostic(mkDiag(SdkSeverity.error));
    expect(lsp.severity).toBe(LspSeverity.Error);
  });

  it("maps warning (2) → LSP Warning (2)", () => {
    const lsp = toLspDiagnostic(mkDiag(SdkSeverity.warning));
    expect(lsp.severity).toBe(LspSeverity.Warning);
  });

  it("maps info (3) → LSP Information (3)", () => {
    const lsp = toLspDiagnostic(mkDiag(SdkSeverity.info));
    expect(lsp.severity).toBe(LspSeverity.Information);
  });

  it("maps hint (4) → LSP Hint (4)", () => {
    const lsp = toLspDiagnostic(mkDiag(SdkSeverity.hint));
    expect(lsp.severity).toBe(LspSeverity.Hint);
  });
});

describe("toLspDiagnostic — message and code", () => {
  it("copies message and code verbatim", () => {
    const lsp = toLspDiagnostic(mkDiag(SdkSeverity.error));
    expect(lsp.message).toBe("Test diagnostic");
    expect(lsp.code).toBe("OXML001");
  });
});

describe("toLspDiagnostic — range handling", () => {
  it("copies a provided range", () => {
    const diag = mkDiag(SdkSeverity.error, {
      start: { line: 3, character: 5 },
      end: { line: 3, character: 12 },
    });
    const lsp = toLspDiagnostic(diag);
    expect(lsp.range.start).toEqual({ line: 3, character: 5 });
    expect(lsp.range.end).toEqual({ line: 3, character: 12 });
  });

  it("uses {0:0, 0:0} sentinel range when range is absent", () => {
    const lsp = toLspDiagnostic(mkDiag(SdkSeverity.error));
    expect(lsp.range).toEqual({
      start: { line: 0, character: 0 },
      end: { line: 0, character: 0 },
    });
  });
});
