import { describe, expect, it } from "vitest";
import { cx } from "./cx";

describe("cx", () => {
  it("preserves class order and duplicates while dropping falsy values", () => {
    expect(cx("z active", false, "a", "z active", null, undefined, "")).toBe("z active a z active");
  });

  it("returns an empty string when nothing is truthy", () => {
    expect(cx(false, null, undefined)).toBe("");
  });
});
