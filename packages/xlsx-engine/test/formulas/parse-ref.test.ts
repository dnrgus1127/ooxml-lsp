import { describe, expect, it } from "vitest";
import { parseA1 } from "../../src/formulas/parse-ref.js";

describe("parseA1", () => {
  it("parses A1 → col 0, row 0", () => {
    expect(parseA1("A1")).toEqual({ col: 0, row: 0 });
  });

  it("parses B2 → col 1, row 1", () => {
    expect(parseA1("B2")).toEqual({ col: 1, row: 1 });
  });

  it("parses Z1 → col 25, row 0", () => {
    expect(parseA1("Z1")).toEqual({ col: 25, row: 0 });
  });

  it("parses AA1 → col 26, row 0", () => {
    expect(parseA1("AA1")).toEqual({ col: 26, row: 0 });
  });

  it("parses AB3 → col 27, row 2", () => {
    expect(parseA1("AB3")).toEqual({ col: 27, row: 2 });
  });

  it("returns undefined for empty string", () => {
    expect(parseA1("")).toBeUndefined();
  });

  it("returns undefined for digits-only string", () => {
    expect(parseA1("123")).toBeUndefined();
  });

  it("returns undefined for letters-only string", () => {
    expect(parseA1("ABC")).toBeUndefined();
  });

  it("returns undefined for mixed invalid input", () => {
    expect(parseA1("1A")).toBeUndefined();
  });
});
