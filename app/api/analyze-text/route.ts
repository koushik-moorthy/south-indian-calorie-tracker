import { NextResponse } from "next/server";
import { getUserClient } from "@/lib/supabase";
import { rateLimit } from "@/lib/rateLimit";
import { getUserOpenAI, NoApiKeyError } from "@/lib/userOpenAI";
import { runJsonCompletion, TEXT_SYSTEM_PROMPT, parseAnalysis } from "@/lib/openai";
import { apiError } from "@/lib/apiError";

export const runtime = "nodejs";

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

  let food: string;
  try {
    const body = await request.json();
    food = String(body?.food ?? "").trim();
  } catch {
    return apiError(400, "INVALID_REQUEST_BODY");
  }

  if (!food) {
    return apiError(400, "FOOD_REQUIRED");
  }
  if (food.length > 200) {
    return apiError(400, "FOOD_TOO_LONG");
  }

  try {
    const { client, model } = await getUserOpenAI(auth.supabase, auth.user.id);
    const raw = await runJsonCompletion(client, model, [
      { role: "system", content: TEXT_SYSTEM_PROMPT },
      { role: "user", content: food },
    ]);
    return NextResponse.json(parseAnalysis(raw));
  } catch (err) {
    if (err instanceof NoApiKeyError) {
      return apiError(400, "OPENAI_API_KEY_REQUIRED");
    }
    console.error("analyze-text error:", err);
    return apiError(502, "ANALYZE_TEXT_FAILED");
  }
}
