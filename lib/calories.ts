/** Maximum calories allowed in one manually entered or edited log entry. */
export const MAX_CALORIES_PER_ENTRY = 20_000;

/**
 * Parse, round, and range-check a calorie value consistently at the UI and API
 * boundaries. `null` means the value is absent, malformed, or out of range.
 */
export function parseEntryCalories(value: unknown): number | null {
  if (value == null || (typeof value === "string" && value.trim() === "")) return null;

  const calories = Number(value);
  if (!Number.isFinite(calories) || calories < 0 || calories > MAX_CALORIES_PER_ENTRY) {
    return null;
  }

  return Math.round(calories);
}
