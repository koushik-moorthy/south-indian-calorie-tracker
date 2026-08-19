import { NextResponse } from "next/server";
import type { ApiError, ApiErrorCode } from "./types";

type ApiErrorStatus = 400 | 401 | 429 | 502;

export const API_ERROR_MESSAGES: Record<ApiErrorCode, string> = {
  NOT_SIGNED_IN: "Not signed in.",
  RATE_LIMITED: "Too many requests. Please wait a moment and try again.",
  INVALID_REQUEST_BODY: "Invalid request body.",
  INVALID_UPLOAD: "Invalid upload.",
  IMAGE_REQUIRED: "Please select an image.",
  UNSUPPORTED_IMAGE_TYPE: "Unsupported image type. Use JPG, PNG, or WEBP.",
  IMAGE_TOO_LARGE: "Image is too large. Maximum size is 10 MB.",
  INVALID_IMAGE_CONTENT: "That file is not a valid JPG, PNG, or WEBP image.",
  FOOD_REQUIRED: "Please enter a food name.",
  FOOD_TOO_LONG: "That input is too long. Please shorten it.",
  QUESTION_REQUIRED: "Please type a question.",
  INVALID_AGE: "Age must be between 13 and 100.",
  INVALID_SEX: "Please select a sex.",
  INVALID_HEIGHT: "Height must be between 80 and 250 cm.",
  INVALID_PROFILE_WEIGHT: "Weight must be between 25 and 400 kg.",
  INVALID_BODY_FAT: "Body fat % must be between 3 and 60, or left blank.",
  INVALID_ACTIVITY_LEVEL: "Please select an activity level.",
  INVALID_GOAL_WEIGHT: "Goal weight must be between 25 and 400 kg.",
  INVALID_TARGET_DATE: "Please choose a valid target date.",
  TARGET_DATE_NOT_FUTURE: "Target date must be in the future.",
  MISSING_FOOD_NAME: "Missing food name.",
  INVALID_CALORIES: "Calories must be between 0 and 20,000.",
  MISSING_ENTRY_ID: "Missing entry id.",
  EMPTY_FOOD_NAME: "Food name can't be empty.",
  NOTHING_TO_UPDATE: "Nothing to update.",
  INVALID_WEIGHT: "Enter a weight between 25 and 400 kg.",
  MISSING_WEIGHT_ID: "Missing id.",
  OPENAI_API_KEY_REQUIRED: "Add your OpenAI API key in Settings to analyze foods.",
  ANALYZE_TEXT_FAILED: "Something went wrong analyzing your food.",
  ANALYZE_IMAGE_FAILED: "Something went wrong analyzing your image.",
  ASK_FAILED: "Something went wrong answering your question.",
  INSIGHTS_FAILED: "Something went wrong generating insights.",
  PLAN_FAILED: "Something went wrong building your plan.",
  SUGGESTIONS_FAILED: "Something went wrong generating suggestions.",
  PERFORMANCE_FAILED: "Something went wrong generating your review.",
  DATABASE_UNAVAILABLE: "Could not reach the database. Please try again.",
  SETTINGS_LOAD_FAILED: "Could not load settings.",
  SETTINGS_SAVE_FAILED: "Could not save settings.",
};

/** Return a typed API error response with an allowlisted client-facing message. */
export function apiError(
  status: ApiErrorStatus,
  code: ApiErrorCode,
  init?: Pick<ResponseInit, "headers">
): NextResponse<ApiError> {
  return NextResponse.json({ code, error: API_ERROR_MESSAGES[code] }, { status, ...init });
}
