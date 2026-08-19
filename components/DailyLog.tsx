"use client";

import { useState } from "react";
import type { LogEntry, Nutrition } from "@/lib/types";
import { totalCalories } from "@/lib/api";
import { sumNutrition } from "@/lib/nutrition";
import { todayKey, entriesForDay, shiftDayKey, formatDayLabel } from "@/lib/dates";
import NutritionBreakdown from "./NutritionBreakdown";
import ExportButtons from "./ExportButtons";
import LogEntryEditor from "./LogEntryEditor";

interface Props {
  /** All of the user's entries, across every day. */
  entries: LogEntry[];
  loading?: boolean;
  onRemove: (id: string) => void;
  /** Update a logged entry's name/calories/macros. */
  onUpdate: (
    id: string,
    patch: { foodName: string; calories: number; nutrition: Nutrition }
  ) => Promise<void>;
  /** Clear all entries on the given day key ("YYYY-MM-DD"). */
  onClearDay: (dayKey: string) => void;
  /** The active day key ("YYYY-MM-DD"), shared with the entry forms. */
  selectedDay: string;
  /** Change the active day. */
  onSelectDay: (key: string) => void;
}

export default function DailyLog({
  entries,
  loading = false,
  onRemove,
  onUpdate,
  onClearDay,
  selectedDay,
  onSelectDay,
}: Props) {
  const [editingId, setEditingId] = useState<string | null>(null);

  const today = todayKey();
  const isToday = selectedDay === today;
  const dayEntries = entriesForDay(entries, selectedDay);
  const total = totalCalories(dayEntries);
  const dayNutrition = sumNutrition(dayEntries);

  const navBtn =
    "ui-icon-button h-10 w-10 disabled:cursor-not-allowed disabled:opacity-40";

  return (
    <section className="ui-card p-5">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="ui-title">Calorie Log</h2>
        {dayEntries.length > 0 && (
          <button
            type="button"
            onClick={() => onClearDay(selectedDay)}
            className="min-h-10 px-1 text-sm font-medium text-red-600 transition-colors hover:text-red-700 dark:text-red-400 dark:hover:text-red-300"
          >
            Clear this day
          </button>
        )}
      </div>

      {loading ? (
        <p className="py-6 text-center text-sm text-slate-400">
          Loading your log…
        </p>
      ) : (
        <>
          {/* Day navigator */}
          <div className="mb-4 flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => onSelectDay(shiftDayKey(selectedDay, -1))}
              aria-label="Previous day"
              className={navBtn}
            >
              ‹
            </button>
            <div className="text-center">
              <div className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                {formatDayLabel(selectedDay, today)}
              </div>
              {!isToday && (
                <button
                  type="button"
                  onClick={() => onSelectDay(today)}
                  className="min-h-10 px-1 text-xs font-medium text-brand-700 transition-colors hover:underline dark:text-brand-400"
                >
                  Jump to today
                </button>
              )}
            </div>
            <button
              type="button"
              onClick={() => onSelectDay(shiftDayKey(selectedDay, 1))}
              disabled={isToday}
              aria-label="Next day"
              className={navBtn}
            >
              ›
            </button>
          </div>

          {dayEntries.length === 0 ? (
            <p className="py-6 text-center text-sm text-slate-400">
              Nothing logged on this day.
            </p>
          ) : (
            <>
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-left text-slate-500 dark:border-slate-700 dark:text-slate-400">
                    <th className="py-2 font-medium">Food Item</th>
                    <th className="py-2 text-right font-medium">Calories</th>
                    <th className="w-[6.5rem] py-2 text-right font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {dayEntries.map((entry) =>
                    editingId === entry.id ? (
                      <tr key={entry.id}>
                        <td colSpan={3} className="py-2">
                          <LogEntryEditor
                            entry={entry}
                            onSave={(patch) => onUpdate(entry.id, patch)}
                            onClose={() => setEditingId(null)}
                          />
                        </td>
                      </tr>
                    ) : (
                      <tr
                        key={entry.id}
                        className="border-b border-slate-100 transition-colors hover:bg-slate-50/70 dark:border-slate-800 dark:hover:bg-slate-800/40"
                      >
                        <td className="py-2.5 text-slate-800 dark:text-slate-200">
                          {entry.foodName}
                        </td>
                        <td className="py-2.5 text-right font-medium text-slate-900 dark:text-slate-100">
                          {entry.calories.toLocaleString()}
                        </td>
                        <td className="w-[6.5rem] py-2.5 text-right">
                          <div className="grid grid-cols-2 gap-1">
                            <button
                              type="button"
                              onClick={() => setEditingId(entry.id)}
                              aria-label={`Edit ${entry.foodName}`}
                              className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-md border border-brand-200 bg-brand-50 px-1 text-xs font-semibold text-brand-700 transition-colors hover:bg-brand-100 dark:border-brand-500/40 dark:bg-brand-500/10 dark:text-brand-300 dark:hover:bg-brand-500/20"
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => onRemove(entry.id)}
                              aria-label={`Delete ${entry.foodName}`}
                              className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-md border border-red-200 bg-red-50 px-1 text-xs font-semibold text-red-700 transition-colors hover:bg-red-100 dark:border-red-500/40 dark:bg-red-500/10 dark:text-red-300 dark:hover:bg-red-500/20"
                            >
                              Delete
                            </button>
                          </div>
                        </td>
                      </tr>
                    )
                  )}
                </tbody>
              </table>

              <div className="mt-4 flex items-center justify-between border-t border-slate-200 pt-3 dark:border-slate-700">
                <span className="font-semibold text-slate-900 dark:text-slate-100">
                  Total Calories
                </span>
                <span className="text-lg font-bold text-brand-600 dark:text-brand-500">
                  {total.toLocaleString()} kcal
                </span>
              </div>

              <div className="mt-4">
                <NutritionBreakdown
                  nutrition={dayNutrition}
                  title="Day Totals (estimated)"
                  compact
                />
              </div>
            </>
          )}

          <div className="mt-4 border-t border-slate-200 pt-3 dark:border-slate-700">
            <ExportButtons entries={entries} />
          </div>
        </>
      )}
    </section>
  );
}
