import { describe, it, expect } from "vitest";
import { loadPackage } from "@ooxml-tools/ooxml-core";
import {
  buildMinimalPptx,
  brokenPptxLayoutRef,
} from "@ooxml-tools/test-fixtures";
import { buildPresentationGraph } from "../../src/graph/builder.js";
import { InheritanceResolver } from "../../src/inheritance/resolver.js";
import { runPptxDiagnostics } from "../../src/diagnostics/run.js";

describe("runPptxDiagnostics", () => {
  it("returns no diagnostics for a valid minimal pptx", async () => {
    const { pkg } = await loadPackage(buildMinimalPptx());
    const graph = buildPresentationGraph(pkg);
    const resolver = new InheritanceResolver(graph);
    const diags = runPptxDiagnostics(graph, resolver);
    expect(diags).toHaveLength(0);
  });

  it("emits PPTX001 for broken layout ref", async () => {
    const { pkg } = await loadPackage(brokenPptxLayoutRef());
    const graph = buildPresentationGraph(pkg);
    const resolver = new InheritanceResolver(graph);
    const diags = runPptxDiagnostics(graph, resolver);
    expect(diags.length).toBeGreaterThan(0);
    const d = diags.find((x) => x.code === "PPTX001");
    expect(d).toBeDefined();
    expect(d?.partPath).toBe("ppt/slides/slide1.xml");
  });
});
