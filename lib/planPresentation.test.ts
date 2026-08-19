import { describe, expect, it } from "vitest";
import { planSafetyDisclaimer, planTargetDate } from "./planPresentation";

describe("planTargetDate", () => {
  it("uses the realistic adjusted date for an infeasible plan", () => {
    expect(
      planTargetDate({ feasible: false, adjustedTargetDate: "2026-11-15" }, "2026-09-01")
    ).toBe("2026-11-15");
  });

  it("keeps the requested date when no adjusted date is available", () => {
    expect(planTargetDate({ feasible: false, adjustedTargetDate: null }, "2026-09-01")).toBe(
      "2026-09-01"
    );
  });
});

describe("planSafetyDisclaimer", () => {
  it("does not duplicate consultation language already present in a safety note", () => {
    const disclaimer = planSafetyDisclaimer("Consult a doctor before changing your diet.");

    expect(disclaimer).toContain("not medical advice");
    expect(disclaimer.match(/consult/gi)).toHaveLength(1);
  });
});
