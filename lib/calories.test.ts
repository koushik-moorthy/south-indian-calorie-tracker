import { describe, expect, it } from "vitest";
import { MAX_CALORIES_PER_ENTRY, parseEntryCalories } from "./calories";

describe("parseEntryCalories", () => {
  it("accepts the maximum permitted calorie value", () => {
    expect(parseEntryCalories(String(MAX_CALORIES_PER_ENTRY))).toBe(MAX_CALORIES_PER_ENTRY);
  });

  it("rejects a calorie value above the permitted maximum", () => {
    expect(parseEntryCalories("20001")).toBeNull();
    expect(parseEntryCalories(20_000.1)).toBeNull();
    expect(parseEntryCalories(null)).toBeNull();
  });

  it("rounds valid decimal values consistently for UI and API callers", () => {
    expect(parseEntryCalories(123.6)).toBe(124);
  });
});
