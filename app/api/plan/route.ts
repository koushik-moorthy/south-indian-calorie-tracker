import { NextResponse } from "next/server";
import { getUserClient } from "@/lib/supabase";
import { rateLimit } from "@/lib/rateLimit";
import { getUserOpenAI, NoApiKeyError } from "@/lib/userOpenAI";
import { runJsonCompletion, PLAN_SYSTEM_PROMPT } from "@/lib/openai";
import { parsePlan, type ActivityLevel, type Sex } from "@/lib/plan";
import { apiError } from "@/lib/apiError";
import type { ApiErrorCode } from "@/lib/types";

export const runtime = "nodejs";

const ACTIVITY_LEVELS: ActivityLevel[] = [
  "sedentary",
  "light",
  "moderate",
  "active",
  "very_active",
];

interface ProfileInput {
  age: number;
  sex: Sex;
  heightCm: number;
  weightKg: number;
  bodyFatPct: number | null;
  activityLevel: ActivityLevel;
  goalWeightKg: number;
  targetDate: string;
}

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

/** Validate the profile; returns a client-safe error code or null if valid. */
function validate(p: ProfileInput): ApiErrorCode | null {
  if (!Number.isFinite(p.age) || p.age < 13 || p.age > 100)
    return "INVALID_AGE";
  if (p.sex !== "male" && p.sex !== "female") return "INVALID_SEX";
  if (!Number.isFinite(p.heightCm) || p.heightCm < 80 || p.heightCm > 250)
    return "INVALID_HEIGHT";
  if (!Number.isFinite(p.weightKg) || p.weightKg < 25 || p.weightKg > 400)
    return "INVALID_PROFILE_WEIGHT";
  if (
    p.bodyFatPct !== null &&
    (!Number.isFinite(p.bodyFatPct) || p.bodyFatPct < 3 || p.bodyFatPct > 60)
  )
    return "INVALID_BODY_FAT";
  if (!ACTIVITY_LEVELS.includes(p.activityLevel))
    return "INVALID_ACTIVITY_LEVEL";
  if (!Number.isFinite(p.goalWeightKg) || p.goalWeightKg < 25 || p.goalWeightKg > 400)
    return "INVALID_GOAL_WEIGHT";
  if (!DATE_RE.test(p.targetDate)) return "INVALID_TARGET_DATE";

  const today = new Date().toISOString().slice(0, 10);
  if (p.targetDate <= today) return "TARGET_DATE_NOT_FUTURE";
  return null;
}

function readProfile(body: unknown): ProfileInput {
  const b = (body ?? {}) as Record<string, unknown>;
  const num = (v: unknown) => (typeof v === "number" ? v : parseFloat(String(v)));
  const bodyFat = b.bodyFatPct;
  return {
    age: num(b.age),
    sex: b.sex as Sex,
    heightCm: num(b.heightCm),
    weightKg: num(b.weightKg),
    bodyFatPct:
      bodyFat === null || bodyFat === undefined || bodyFat === "" ? null : num(bodyFat),
    activityLevel: b.activityLevel as ActivityLevel,
    goalWeightKg: num(b.goalWeightKg),
    targetDate: String(b.targetDate ?? ""),
  };
}

export async function POST(request: Request) {
  const auth = await getUserClient(request);
  if (!auth) {
    return apiError(401, "NOT_SIGNED_IN");
  }

  const rl = rateLimit(`ai:${auth.user.id}`);
  if (!rl.ok) {
    return apiError(429, "RATE_LIMITED", {
      headers: { "Retry-After": String(rl.retryAfterSec) },
    });
  }

  let profile: ProfileInput;
  try {
    profile = readProfile(await request.json());
  } catch {
    return apiError(400, "INVALID_REQUEST_BODY");
  }

  const invalid = validate(profile);
  if (invalid) {
    return apiError(400, invalid);
  }

  const calorieFloor = profile.sex === "female" ? 1200 : 1500;
  const today = new Date().toISOString().slice(0, 10);

  const userContent = [
    `Today is ${today}.`,
    `Age: ${profile.age}`,
    `Sex: ${profile.sex}`,
    `Height: ${profile.heightCm} cm`,
    `Current weight: ${profile.weightKg} kg`,
    profile.bodyFatPct != null ? `Body fat: ${profile.bodyFatPct}%` : "Body fat: unknown",
    `Activity level: ${profile.activityLevel}`,
    `Goal weight: ${profile.goalWeightKg} kg`,
    `Target date: ${profile.targetDate}`,
  ].join("\n");

  try {
    const { client, model } = await getUserOpenAI(auth.supabase, auth.user.id);
    const raw = await runJsonCompletion(client, model, [
      { role: "system", content: PLAN_SYSTEM_PROMPT },
      { role: "user", content: userContent },
    ]);
    return NextResponse.json(parsePlan(raw, { calorieFloor }));
  } catch (err) {
    if (err instanceof NoApiKeyError) {
      return apiError(400, "OPENAI_API_KEY_REQUIRED");
    }
    console.error("plan error:", err);
    return apiError(502, "PLAN_FAILED");
  }
}
