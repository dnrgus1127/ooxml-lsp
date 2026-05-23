import { describe, expect, it } from "vitest";
import { DefinedNameIndex } from "../../src/defined-names/index.js";
import type { DefinedName } from "../../src/types.js";

describe("DefinedNameIndex", () => {
  it("builds from an empty array", () => {
    const index = DefinedNameIndex.from([]);
    expect(index.byName.size).toBe(0);
  });

  it("stores all defined names by name key", () => {
    const names: DefinedName[] = [
      { name: "MyRange", refersTo: "Sheet1!$A$1" },
      { name: "TaxRate", refersTo: "0.2" },
    ];
    const index = DefinedNameIndex.from(names);
    expect(index.byName.size).toBe(2);
  });

  it("get() returns the matching DefinedName", () => {
    const index = DefinedNameIndex.from([
      { name: "MyRange", refersTo: "Sheet1!$A$1" },
    ]);
    expect(index.get("MyRange")).toEqual({
      name: "MyRange",
      refersTo: "Sheet1!$A$1",
    });
  });

  it("get() returns undefined for unknown name", () => {
    const index = DefinedNameIndex.from([
      { name: "MyRange", refersTo: "Sheet1!$A$1" },
    ]);
    expect(index.get("unknown")).toBeUndefined();
  });

  it("get() is case-sensitive", () => {
    const index = DefinedNameIndex.from([
      { name: "MyRange", refersTo: "Sheet1!$A$1" },
    ]);
    expect(index.get("myrange")).toBeUndefined();
    expect(index.get("MYRANGE")).toBeUndefined();
  });

  it("byName map is iterable", () => {
    const names: DefinedName[] = [
      { name: "A", refersTo: "1" },
      { name: "B", refersTo: "2" },
    ];
    const index = DefinedNameIndex.from(names);
    const keys = [...index.byName.keys()];
    expect(keys).toContain("A");
    expect(keys).toContain("B");
  });
});
