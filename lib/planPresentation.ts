/**
 * The date a plan can truthfully promise in the UI. Infeasible plans may have
 * a safer, later date supplied by the planner.
 */
export function planTargetDate(
  result: { feasible: boolean; adjustedTargetDate: string | null },
  requestedTargetDate: string
): string {
  return !result.feasible && result.adjustedTargetDate
    ? result.adjustedTargetDate
    : requestedTargetDate;
}

const STANDARD_MEDICAL_DISCLAIMER =
  "These are estimates, not medical advice. Consult a professional before significant changes.";

/**
 * Combine the model's safety note with one clear medical disclaimer. When the
 * note already asks the user to consult someone, do not repeat that instruction.
 */
export function planSafetyDisclaimer(safetyNote: string): string {
  const note = safetyNote.trim();
  if (!note) return STANDARD_MEDICAL_DISCLAIMER;

  if (/\bconsult\w*\b/i.test(note)) {
    return `${note} These are estimates, not medical advice.`;
  }

  return `${note} ${STANDARD_MEDICAL_DISCLAIMER}`;
}
