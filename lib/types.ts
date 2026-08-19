export type Confidence = "high" | "medium" | "low";

/**
 * Macro breakdown (in grams) for the full quantity analyzed. Any value the
 * model cannot reasonably estimate is `null` and hidden in the UI.
 */
export interface Nutrition {
  protein_g: number | null;
  carbs_g: number | null;
  fat_g: number | null;
  fiber_g: number | null;
  sugar_g: number | null;
}

/**
 * Normalized analysis result used everywhere in the UI.
 * Both the text and image API routes return this shape.
 */
export interface AnalysisResult {
  foodName: string;
  quantity: number;
  servingSize: string;
  calories: number;
  confidence: Confidence;
  notes: string;
  nutrition: Nutrition;
}

/** A single item saved to today's log in localStorage. */
export interface LogEntry {
  id: string;
  foodName: string;
  calories: number;
  nutrition: Nutrition;
  addedAt: number; // epoch ms
}

/** A daily weight check-in for progress tracking. */
export interface WeightEntry {
  id: string;
  weightKg: number;
  recordedOn: string; // "YYYY-MM-DD"
}

/** Stable, client-safe error codes returned by API routes. */
export type ApiErrorCode =
  | "NOT_SIGNED_IN"
  | "RATE_LIMITED"
  | "INVALID_REQUEST_BODY"
  | "INVALID_UPLOAD"
  | "IMAGE_REQUIRED"
  | "UNSUPPORTED_IMAGE_TYPE"
  | "IMAGE_TOO_LARGE"
  | "INVALID_IMAGE_CONTENT"
  | "FOOD_REQUIRED"
  | "FOOD_TOO_LONG"
  | "QUESTION_REQUIRED"
  | "INVALID_AGE"
  | "INVALID_SEX"
  | "INVALID_HEIGHT"
  | "INVALID_PROFILE_WEIGHT"
  | "INVALID_BODY_FAT"
  | "INVALID_ACTIVITY_LEVEL"
  | "INVALID_GOAL_WEIGHT"
  | "INVALID_TARGET_DATE"
  | "TARGET_DATE_NOT_FUTURE"
  | "MISSING_FOOD_NAME"
  | "INVALID_CALORIES"
  | "MISSING_ENTRY_ID"
  | "EMPTY_FOOD_NAME"
  | "NOTHING_TO_UPDATE"
  | "INVALID_WEIGHT"
  | "MISSING_WEIGHT_ID"
  | "OPENAI_API_KEY_REQUIRED"
  | "ANALYZE_TEXT_FAILED"
  | "ANALYZE_IMAGE_FAILED"
  | "ASK_FAILED"
  | "INSIGHTS_FAILED"
  | "PLAN_FAILED"
  | "SUGGESTIONS_FAILED"
  | "PERFORMANCE_FAILED"
  | "DATABASE_UNAVAILABLE"
  | "SETTINGS_LOAD_FAILED"
  | "SETTINGS_SAVE_FAILED";

/** Standard error payload returned by the API routes. */
export interface ApiError {
  error: string;
  code: ApiErrorCode;
}
