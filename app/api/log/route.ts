import { NextResponse } from "next/server";
import { getUserClient, LOG_TABLE } from "@/lib/supabase";
import { isoFromAddedAt } from "@/lib/dates";
import { parseEntryCalories } from "@/lib/calories";
import { apiError } from "@/lib/apiError";
import type { LogEntry, Nutrition } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface LogRow {
  id: string;
  food_name: string;
  calories: number;
  nutrition: Nutrition | null;
  created_at: string;
}

const EMPTY_NUTRITION: Nutrition = {
  protein_g: null,
  carbs_g: null,
  fat_g: null,
  fiber_g: null,
  sugar_g: null,
};

function rowToEntry(row: LogRow): LogEntry {
  return {
    id: row.id,
    foodName: row.food_name,
    calories: row.calories,
    nutrition: row.nutrition ?? { ...EMPTY_NUTRITION },
    addedAt: new Date(row.created_at).getTime(),
  };
}

// List the signed-in user's log entries (oldest first).
export async function GET(request: Request) {
  const auth = await getUserClient(request);
  if (!auth) return apiError(401, "NOT_SIGNED_IN");
  try {
    const { data, error } = await auth.supabase
      .from(LOG_TABLE)
      .select("id, food_name, calories, nutrition, created_at")
      .eq("user_id", auth.user.id)
      .order("created_at", { ascending: true });
    if (error) throw error;
    return NextResponse.json((data as LogRow[]).map(rowToEntry));
  } catch (err) {
    console.error("log GET error:", err);
    return apiError(502, "DATABASE_UNAVAILABLE");
  }
}

// Add an entry for the signed-in user.
export async function POST(request: Request) {
  const auth = await getUserClient(request);
  if (!auth) return apiError(401, "NOT_SIGNED_IN");

  let body: { foodName?: string; calories?: unknown; nutrition?: Nutrition; addedAt?: number };
  try {
    body = await request.json();
  } catch {
    return apiError(400, "INVALID_REQUEST_BODY");
  }

  const foodName = String(body.foodName ?? "").trim();
  if (!foodName) {
    return apiError(400, "MISSING_FOOD_NAME");
  }
  const calories = parseEntryCalories(body.calories);
  if (calories === null) {
    return apiError(400, "INVALID_CALORIES");
  }

  try {
    const createdAt = isoFromAddedAt(body.addedAt);
    const row: Record<string, unknown> = {
      user_id: auth.user.id,
      food_name: foodName,
      calories,
      nutrition: body.nutrition ?? null,
    };
    if (createdAt) row.created_at = createdAt;

    const { data, error } = await auth.supabase
      .from(LOG_TABLE)
      .insert(row)
      .select("id, food_name, calories, nutrition, created_at")
      .single();
    if (error) throw error;
    return NextResponse.json(rowToEntry(data as LogRow));
  } catch (err) {
    console.error("log POST error:", err);
    return apiError(502, "DATABASE_UNAVAILABLE");
  }
}

// Update an existing entry's name, calories, and/or macros.
export async function PATCH(request: Request) {
  const auth = await getUserClient(request);
  if (!auth) return apiError(401, "NOT_SIGNED_IN");

  let body: { id?: string; foodName?: string; calories?: unknown; nutrition?: Nutrition | null };
  try {
    body = await request.json();
  } catch {
    return apiError(400, "INVALID_REQUEST_BODY");
  }

  const id = String(body.id ?? "");
  if (!id) return apiError(400, "MISSING_ENTRY_ID");

  const update: Record<string, unknown> = {};
  if (body.foodName !== undefined) {
    const name = String(body.foodName).trim();
    if (!name) return apiError(400, "EMPTY_FOOD_NAME");
    update.food_name = name;
  }
  if (body.calories !== undefined) {
    const calories = parseEntryCalories(body.calories);
    if (calories === null) {
      return apiError(400, "INVALID_CALORIES");
    }
    update.calories = calories;
  }
  if (body.nutrition !== undefined) {
    update.nutrition = body.nutrition; // object or null
  }
  if (Object.keys(update).length === 0) {
    return apiError(400, "NOTHING_TO_UPDATE");
  }

  try {
    const { data, error } = await auth.supabase
      .from(LOG_TABLE)
      .update(update)
      .eq("user_id", auth.user.id)
      .eq("id", id)
      .select("id, food_name, calories, nutrition, created_at")
      .single();
    if (error) throw error;
    return NextResponse.json(rowToEntry(data as LogRow));
  } catch (err) {
    console.error("log PATCH error:", err);
    return apiError(502, "DATABASE_UNAVAILABLE");
  }
}

// Delete one entry (?id=...) or clear all of the user's entries.
export async function DELETE(request: Request) {
  const auth = await getUserClient(request);
  if (!auth) return apiError(401, "NOT_SIGNED_IN");

  const id = new URL(request.url).searchParams.get("id");
  try {
    let query = auth.supabase.from(LOG_TABLE).delete().eq("user_id", auth.user.id);
    if (id) query = query.eq("id", id);
    const { error } = await query;
    if (error) throw error;
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("log DELETE error:", err);
    return apiError(502, "DATABASE_UNAVAILABLE");
  }
}
