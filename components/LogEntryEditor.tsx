"use client";

import { useState } from "react";
import type { LogEntry, Nutrition } from "@/lib/types";
import { NUTRIENT_FIELDS } from "@/lib/nutrition";
import { MAX_CALORIES_PER_ENTRY, parseEntryCalories } from "@/lib/calories";

interface Props {
  entry: LogEntry;
  onSave: (patch: {
    foodName: string;
    calories: number;
    nutrition: Nutrition;
  }) => Promise<void>;
  onClose: () => void;
}

const fieldClass = "ui-input px-2.5 py-1.5 text-sm";

export default function LogEntryEditor({ entry, onSave, onClose }: Props) {
  const [name, setName] = useState(entry.foodName);
  const [calories, setCalories] = useState(String(entry.calories));
  const [macros, setMacros] = useState<Record<keyof Nutrition, string>>(() => {
    const init = {} as Record<keyof Nutrition, string>;
    for (const f of NUTRIENT_FIELDS) {
      const v = entry.nutrition?.[f.key];
      init[f.key] = v != null ? String(v) : "";
    }
    return init;
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    const food = name.trim();
    const kcal = parseEntryCalories(calories);
    if (!food) {
      setError("Food name can't be empty.");
      return;
    }
    if (kcal === null) {
      setError(`Enter calories between 0 and ${MAX_CALORIES_PER_ENTRY.toLocaleString()}.`);
      return;
    }

    const nutrition = {} as Nutrition;
    for (const f of NUTRIENT_FIELDS) {
      const raw = macros[f.key].trim();
      if (raw === "") {
        nutrition[f.key] = null;
        continue;
      }
      const n = parseFloat(raw);
      nutrition[f.key] = Number.isFinite(n) && n >= 0 ? Math.round(n * 10) / 10 : null;
    }

    setSaving(true);
    try {
      await onSave({ foodName: food, calories: kcal, nutrition });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save changes.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form
      noValidate
      onSubmit={handleSubmit}
      className="space-y-2 rounded-xl border border-brand-200 bg-brand-50/40 p-3 dark:border-brand-500/30 dark:bg-brand-500/10"
    >
      <div className="flex flex-col gap-2 sm:flex-row">
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Food name"
          aria-label="Food name"
          className={`flex-1 ${fieldClass}`}
        />
        <input
          type="number"
          inputMode="numeric"
          min={0}
          max={MAX_CALORIES_PER_ENTRY}
          value={calories}
          onChange={(e) => setCalories(e.target.value)}
          placeholder="kcal"
          aria-label="Calories"
          className={`sm:w-24 ${fieldClass}`}
        />
      </div>

      <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
        {NUTRIENT_FIELDS.map((f) => (
          <label key={f.key} className="text-xs text-slate-500 dark:text-slate-400">
            {f.label} ({f.unit})
            <input
              type="number"
              inputMode="decimal"
              min={0}
              step={0.1}
              value={macros[f.key]}
              onChange={(e) => setMacros((m) => ({ ...m, [f.key]: e.target.value }))}
              aria-label={f.label}
              className={`mt-0.5 ${fieldClass}`}
            />
          </label>
        ))}
      </div>

      <div className="flex items-center gap-3">
        <button
          type="submit"
          disabled={saving}
          aria-busy={saving}
          className="ui-primary px-3 py-1.5 text-sm"
        >
          {saving ? "Saving…" : "Save"}
        </button>
        <button
          type="button"
          onClick={onClose}
          className="min-h-10 px-1 text-sm font-medium text-slate-500 transition-colors hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200"
        >
          Cancel
        </button>
        {error && (
          <span
            role="alert"
            className="text-sm text-red-600 dark:text-red-400"
          >
            {error}
          </span>
        )}
      </div>
    </form>
  );
}
