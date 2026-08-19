import { NextResponse } from "next/server";
import { getUserClient } from "@/lib/supabase";
import { rateLimit } from "@/lib/rateLimit";
import { getUserOpenAI, NoApiKeyError } from "@/lib/userOpenAI";
import { runJsonCompletion, IMAGE_SYSTEM_PROMPT, parseAnalysis } from "@/lib/openai";
import { sniffImageMime } from "@/lib/imageType";
import { apiError } from "@/lib/apiError";

export const runtime = "nodejs";

const ALLOWED_TYPES = ["image/jpeg", "image/jpg", "image/png", "image/webp"];
const MAX_BYTES = 10 * 1024 * 1024; // 10 MB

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

  let file: File | null = null;
  let note = "";
  try {
    const form = await request.formData();
    const value = form.get("image");
    if (value instanceof File) file = value;
    note = String(form.get("note") ?? "").trim().slice(0, 300);
  } catch {
    return apiError(400, "INVALID_UPLOAD");
  }

  if (!file) {
    return apiError(400, "IMAGE_REQUIRED");
  }
  if (!ALLOWED_TYPES.includes(file.type)) {
    return apiError(400, "UNSUPPORTED_IMAGE_TYPE");
  }
  if (file.size > MAX_BYTES) {
    return apiError(400, "IMAGE_TOO_LARGE");
  }

  let buffer: Buffer;
  let realType: string | null;
  try {
    buffer = Buffer.from(await file.arrayBuffer());
    // Trust the file's actual bytes, not the client-supplied Content-Type.
    realType = sniffImageMime(buffer.subarray(0, 12));
  } catch {
    return apiError(400, "INVALID_UPLOAD");
  }

  if (!realType || !ALLOWED_TYPES.includes(realType)) {
    return apiError(400, "INVALID_IMAGE_CONTENT");
  }

  try {
    const dataUrl = `data:${realType};base64,${buffer.toString("base64")}`;

    const { client, model } = await getUserOpenAI(auth.supabase, auth.user.id);
    const raw = await runJsonCompletion(client, model, [
      { role: "system", content: IMAGE_SYSTEM_PROMPT },
      {
        role: "user",
        content: [
          {
            type: "text",
            text: note
              ? `Analyze this food image. The user adds this context: "${note}". Use it to refine your estimate, but rely on what you actually see.`
              : "Analyze this food image.",
          },
          { type: "image_url", image_url: { url: dataUrl } },
        ],
      },
    ]);
    return NextResponse.json(parseAnalysis(raw));
  } catch (err) {
    if (err instanceof NoApiKeyError) {
      return apiError(400, "OPENAI_API_KEY_REQUIRED");
    }
    console.error("analyze-image error:", err);
    return apiError(502, "ANALYZE_IMAGE_FAILED");
  }
}
