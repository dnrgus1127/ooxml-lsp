import { describe, it, expect, vi } from "vitest";
import { sendPackageLoaded } from "../../src/lsp/notify.js";
import type { LspClientLike } from "../../src/lsp/notify.js";

// ─── Tests ────────────────────────────────────────────────────────────────────

describe("sendPackageLoaded", () => {
  function makeClient(): { client: LspClientLike; sendRequest: ReturnType<typeof vi.fn> } {
    const sendRequest = vi.fn().mockResolvedValue(null);
    const client: LspClientLike = { sendRequest };
    return { client, sendRequest };
  }

  it("calls client.sendRequest with the ooxml/packageLoaded method", async () => {
    const { client, sendRequest } = makeClient();
    await sendPackageLoaded(client, "pkg-001", "xlsx", []);
    expect(sendRequest).toHaveBeenCalledOnce();
    expect(sendRequest.mock.calls[0]![0]).toBe("ooxml/packageLoaded");
  });

  it("passes packageId in the request params", async () => {
    const { client, sendRequest } = makeClient();
    await sendPackageLoaded(client, "pkg-docx-42", "docx", []);
    const params = sendRequest.mock.calls[0]![1] as Record<string, unknown>;
    expect(params.packageId).toBe("pkg-docx-42");
  });

  it("passes kind in the request params", async () => {
    const { client, sendRequest } = makeClient();
    await sendPackageLoaded(client, "pkg-001", "pptx", []);
    const params = sendRequest.mock.calls[0]![1] as Record<string, unknown>;
    expect(params.kind).toBe("pptx");
  });

  it("passes parts array in the request params", async () => {
    const { client, sendRequest } = makeClient();
    const parts = [
      { path: "xl/workbook.xml", contentType: "application/xml", text: "<wb/>" },
    ];
    await sendPackageLoaded(client, "pkg-001", "xlsx", parts);
    const params = sendRequest.mock.calls[0]![1] as Record<string, unknown>;
    expect(params.parts).toEqual(parts);
  });

  it("sends an empty parts array when no parts provided", async () => {
    const { client, sendRequest } = makeClient();
    await sendPackageLoaded(client, "pkg-001", "xlsx", []);
    const params = sendRequest.mock.calls[0]![1] as Record<string, unknown>;
    expect(params.parts).toEqual([]);
  });
});
