import { describe, it, expect, vi } from "vitest";
import { createLanguageClient } from "../../src/client/index.js";
import type {
  LanguageClientConstructor,
  LanguageClientLike,
} from "../../src/client/index.js";

// ─── Stub LanguageClient ──────────────────────────────────────────────────────

interface CapturedCtorArgs {
  id: string;
  name: string;
  serverOptions: Record<string, unknown>;
  clientOptions: Record<string, unknown>;
}

function makeStubCtor(): {
  Ctor: LanguageClientConstructor;
  instances: LanguageClientLike[];
  calls: CapturedCtorArgs[];
} {
  const instances: LanguageClientLike[] = [];
  const calls: CapturedCtorArgs[] = [];

  class StubLanguageClient implements LanguageClientLike {
    constructor(
      id: string,
      name: string,
      serverOptions: Record<string, unknown>,
      clientOptions: Record<string, unknown>,
    ) {
      calls.push({ id, name, serverOptions, clientOptions });
      instances.push(this);
    }
    start = vi.fn().mockResolvedValue(undefined);
    stop = vi.fn().mockResolvedValue(undefined);
  }

  return {
    Ctor: StubLanguageClient as unknown as LanguageClientConstructor,
    instances,
    calls,
  };
}

// A stable fake path used instead of require.resolve() in tests.
const FAKE_SERVER_MODULE = "/fake/lsp-server/dist/bin.js";

// ─── Tests ────────────────────────────────────────────────────────────────────

describe("createLanguageClient", () => {
  it("returns an instance created by the injected constructor", () => {
    const { Ctor, instances } = makeStubCtor();
    const client = createLanguageClient(Ctor, FAKE_SERVER_MODULE);
    expect(client).toBe(instances[0]);
  });

  it("passes id 'ooxml-lsp' and name 'OOXML Language Server'", () => {
    const { Ctor, calls } = makeStubCtor();
    createLanguageClient(Ctor, FAKE_SERVER_MODULE);
    expect(calls[0]?.id).toBe("ooxml-lsp");
    expect(calls[0]?.name).toBe("OOXML Language Server");
  });

  it("serverOptions run.module uses the injected server module path", () => {
    const { Ctor, calls } = makeStubCtor();
    createLanguageClient(Ctor, FAKE_SERVER_MODULE);

    const serverOptions = calls[0]?.serverOptions as {
      run?: { module?: string };
      debug?: { module?: string };
    };

    expect(serverOptions.run?.module).toBe(FAKE_SERVER_MODULE);
    expect(serverOptions.run?.module).toMatch(/lsp-server/);
    expect(serverOptions.run?.module).toMatch(/bin\.js/);
  });

  it("serverOptions debug.module matches run.module", () => {
    const { Ctor, calls } = makeStubCtor();
    createLanguageClient(Ctor, FAKE_SERVER_MODULE);

    const serverOptions = calls[0]?.serverOptions as {
      run?: { module?: string };
      debug?: { module?: string };
    };

    expect(serverOptions.debug?.module).toBe(serverOptions.run?.module);
  });

  it("clientOptions documentSelector includes all ooxml schemes", () => {
    const { Ctor, calls } = makeStubCtor();
    createLanguageClient(Ctor, FAKE_SERVER_MODULE);

    const clientOptions = calls[0]?.clientOptions as {
      documentSelector?: Array<{ scheme?: string }>;
    };

    const schemes = (clientOptions.documentSelector ?? []).map(
      (s) => s.scheme,
    );
    expect(schemes).toContain("ooxml-xlsx");
    expect(schemes).toContain("ooxml-docx");
    expect(schemes).toContain("ooxml-pptx");
  });
});
