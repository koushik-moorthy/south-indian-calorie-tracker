"use client";

import SettingsPanel from "@/components/SettingsPanel";
import PlanPanel from "@/components/PlanPanel";
import ImageUploadForm from "@/components/ImageUploadForm";
import TextInputForm from "@/components/TextInputForm";
import ManualEntryForm from "@/components/ManualEntryForm";
import DailyGoal from "@/components/DailyGoal";
import FastingTimer from "@/components/FastingTimer";
import FoodSuggestions from "@/components/FoodSuggestions";
import AskCoach from "@/components/AskCoach";
import DailyLog from "@/components/DailyLog";
import PerformanceReview from "@/components/PerformanceReview";
import DayInsights from "@/components/DayInsights";
import { totalCalories } from "@/lib/api";
import { entriesForDay, formatDayLabel, todayKey } from "@/lib/dates";
import type { FastingState } from "@/lib/fasting";
import type { StoredPlan } from "@/lib/plan";
import type { AnalysisResult, LogEntry, Nutrition, WeightEntry } from "@/lib/types";

interface Props {
  email?: string | null;
  entries: LogEntry[];
  weights: WeightEntry[];
  plan: StoredPlan | null;
  dailyGoal: number | null;
  fasting: FastingState;
  selectedDay: string;
  logLoading: boolean;
  logError: string | null;
  onSignOut: () => Promise<void>;
  onPlanSaved: (stored: StoredPlan) => void;
  onAddWeight: (weightKg: number) => Promise<void>;
  onRemoveWeight: (id: string) => Promise<void>;
  onSelectDay: (key: string) => void;
  onAddToLog: (result: AnalysisResult) => Promise<void>;
  onManualAdd: (foodName: string, calories: number) => Promise<void>;
  onSaveGoal: (goal: number | null) => Promise<void>;
  onFastingChange: (next: FastingState) => Promise<void>;
  onRemove: (id: string) => Promise<void>;
  onUpdate: (
    id: string,
    patch: { foodName: string; calories: number; nutrition: Nutrition }
  ) => Promise<void>;
  onClearDay: (key: string) => Promise<void>;
}

export default function AuthenticatedApp({
  email,
  entries,
  weights,
  plan,
  dailyGoal,
  fasting,
  selectedDay,
  logLoading,
  logError,
  onSignOut,
  onPlanSaved,
  onAddWeight,
  onRemoveWeight,
  onSelectDay,
  onAddToLog,
  onManualAdd,
  onSaveGoal,
  onFastingChange,
  onRemove,
  onUpdate,
  onClearDay,
}: Props) {
  return (
    <div>
      <SettingsPanel email={email} onSignOut={onSignOut} />

      <div className="mb-6">
        <PlanPanel
          plan={plan}
          weights={weights}
          onPlanSaved={onPlanSaved}
          onAddWeight={onAddWeight}
          onRemoveWeight={onRemoveWeight}
        />
      </div>

      {selectedDay !== todayKey() && (
        <div className="mb-4 flex items-center justify-between gap-3 rounded-xl border border-brand-200 bg-brand-50 px-4 py-3 text-sm shadow-sm dark:border-brand-500/30 dark:bg-brand-500/10">
          <span className="font-medium text-brand-800 dark:text-brand-200">
            Adding to {formatDayLabel(selectedDay, todayKey())}
          </span>
          <button
            type="button"
            onClick={() => onSelectDay(todayKey())}
            className="font-medium text-brand-700 hover:underline dark:text-brand-400"
          >
            Jump to today
          </button>
        </div>
      )}

      <div className="space-y-4">
        <section className="ui-card p-5">
          <ImageUploadForm onAddToLog={onAddToLog} />
        </section>

        <section className="ui-card p-5">
          <TextInputForm onAddToLog={onAddToLog} />
        </section>

        <section className="ui-card p-5">
          <ManualEntryForm
            onAdd={onManualAdd}
            dayLabel={formatDayLabel(selectedDay, todayKey())}
          />
        </section>
      </div>

      {logError && (
        <p
          role="alert"
          className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-900/60 dark:bg-red-950/50 dark:text-red-300"
        >
          {logError}
        </p>
      )}

      <div className="mt-6">
        <DailyGoal
          goal={dailyGoal}
          consumed={totalCalories(entriesForDay(entries, selectedDay))}
          onSave={onSaveGoal}
        />
      </div>

      <div className="mt-6">
        <FastingTimer fasting={fasting} onChange={onFastingChange} />
      </div>

      <div className="mt-6">
        <FoodSuggestions entries={entries} plan={plan} dailyGoal={dailyGoal} />
      </div>

      <div className="mt-6">
        <AskCoach entries={entries} plan={plan} dailyGoal={dailyGoal} />
      </div>

      <div className="mt-6">
        <DailyLog
          entries={entries}
          loading={logLoading}
          onRemove={onRemove}
          onUpdate={onUpdate}
          onClearDay={onClearDay}
          selectedDay={selectedDay}
          onSelectDay={onSelectDay}
        />
      </div>

      <div className="mt-6">
        <PerformanceReview
          entries={entries}
          weights={weights}
          plan={plan}
          dailyGoal={dailyGoal}
          fasting={fasting}
        />
      </div>

      <div className="mt-6">
        <DayInsights
          entries={entries}
          weights={weights}
          plan={plan}
          dailyGoal={dailyGoal}
          fasting={fasting}
        />
      </div>
    </div>
  );
}
