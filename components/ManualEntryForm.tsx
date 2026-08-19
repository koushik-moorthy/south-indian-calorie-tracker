"use client";

import { useState } from "react";
import { MAX_CALORIES_PER_ENTRY, parseEntryCalories } from "@/lib/calories";

interface Props {
  /** Add the entry to the active day's log. Resolves once saved. */
  onAdd: (foodName: string, calories: number) => Promise<void>;
  /** Human label for the active day, e.g. "Today" or "Yesterday". */
  dayLabel: string;
}

export default function ManualEntryForm({ onAdd, dayLabel }: Props) {
  const [name, setName] = useState("");
  const [calories, setCalories] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSavedMsg(null);

    const food = name.trim();
    const kcal = parseEntryCalories(calories);
    if (!food) {
      setError("Enter a food name.");
      return;
    }
    if (kcal === null) {
      setError(`Enter calories between 0 and ${MAX_CALORIES_PER_ENTRY.toLocaleString()}.`);
      return;
    }

    setSaving(true);
    try {
      await onAdd(food, kcal);
      setName("");
      setCalories("");
      setSavedMsg(`Added “${food}” to ${dayLabel}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not add to your log.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form noValidate onSubmit={handleSubmit} className="space-y-3">
      <span className="ui-eyebrow block text-brand-600 dark:text-brand-500">
        Add Manually
      </span>

      <div className="flex flex-col gap-2 sm:flex-row">
        <input
          type="text"
          value={name}
          onChange={(e) => {
            setName(e.target.value);
            setSavedMsg(null);
          }}
          placeholder="Food name (e.g. Chicken biryani)"
          autoComplete="off"
          className="ui-input flex-1"
        />
        <input
          type="number"
          inputMode="numeric"
          min={0}
          max={MAX_CALORIES_PER_ENTRY}
          value={calories}
          onChange={(e) => {
            setCalories(e.target.value);
            setSavedMsg(null);
          }}
          placeholder="kcal"
          aria-label="Calories"
          className="ui-input w-full sm:w-24"
        />
        <button
          type="submit"
          disabled={saving}
          aria-busy={saving}
          className="ui-secondary min-h-11 shrink-0 px-4 py-2"
        >
          {saving ? "Adding…" : "Add"}
        </button>
      </div>

      {error && (
        <p role="alert" className="text-sm text-red-600 dark:text-red-400">
          {error}
        </p>
      )}
      {savedMsg && (
        <p
          role="status"
          className="text-sm text-green-600 dark:text-green-400"
        >
          {savedMsg}
        </p>
      )}
    </form>
  );
}
