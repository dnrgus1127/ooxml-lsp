import { describe, it, expect } from "vitest";
import type {
  MsValidateRequest,
  MsValidateResponse,
  MsErrorResponse,
  MsValidationErrorInfo,
} from "../src/protocol.js";

describe("protocol round-trip", () => {
  it("encodes and decodes MsValidateRequest", () => {
    const req: MsValidateRequest = {
      id: "req-1",
      method: "validate",
      params: { packageBytes: "base64data==", fileFormatVersion: "Microsoft365" },
    };
    const decoded = JSON.parse(JSON.stringify(req)) as MsValidateRequest;
    expect(decoded.id).toBe("req-1");
    expect(decoded.method).toBe("validate");
    expect(decoded.params.fileFormatVersion).toBe("Microsoft365");
  });

  it("encodes and decodes MsValidateResponse", () => {
    const info: MsValidationErrorInfo = {
      severity: "error",
      code: "Sch_UnexpectedElementContent",
      message: "Unexpected element",
      partUri: "/word/document.xml",
      xpath: "/w:document/w:body",
      line: 42,
      column: 5,
    };
    const res: MsValidateResponse = { id: "req-1", ok: true, diagnostics: [info] };
    const decoded = JSON.parse(JSON.stringify(res)) as MsValidateResponse;
    expect(decoded.ok).toBe(true);
    expect(decoded.diagnostics).toHaveLength(1);
    expect(decoded.diagnostics[0]?.code).toBe("Sch_UnexpectedElementContent");
  });

  it("encodes and decodes MsErrorResponse", () => {
    const err: MsErrorResponse = {
      id: "req-2",
      ok: false,
      error: { code: "E_LOAD", message: "Failed to load package" },
    };
    const decoded = JSON.parse(JSON.stringify(err)) as MsErrorResponse;
    expect(decoded.ok).toBe(false);
    expect(decoded.error.code).toBe("E_LOAD");
  });
});
