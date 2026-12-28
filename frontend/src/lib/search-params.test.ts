import { describe, expect, it } from "vitest";
import { getFirst, parsePage } from "./search-params";

describe("parsePage", () => {
  it.each([
    ["2", 2],
    [["3", "4"], 3],
    [undefined, 1],
    ["1.5", 1],
    ["-1", 1],
    ["abc", 1],
  ])("reads %j as page %i", (param, expected) => {
    expect(parsePage(param)).toBe(expected);
  });
});

describe("getFirst", () => {
  it("keeps only the first repeated value", () => {
    expect(getFirst(["a", "b"])).toBe("a");
  });
});
