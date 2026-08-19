"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import AuthForm from "@/components/AuthForm";
import { getBrowserSupabase } from "@/lib/supabaseBrowser";
import type { PublicAuthConfig } from "@/lib/authConfig";
import {
  fetchLog,
  addLogEntry,
  updateLogEntry,
  removeLogEntry,
  fetchSettings,
  saveSettings,
  fetchWeights,
  addWeight,
  removeWeight,
  addManualEntry,
} from "@/lib/api";
import { entriesForDay, todayKey, timestampForDayKey } from "@/lib/dates";
import { defaultFasting, type FastingState } from "@/lib/fasting";
import type { AnalysisResult, LogEntry, Nutrition, WeightEntry } from "@/lib/types";
import type { StoredPlan } from "@/lib/plan";

const AuthenticatedApp = dynamic(() => import("@/components/AuthenticatedApp"), {
  loading: () => (
    <p className="rounded-2xl border border-dashed border-slate-300 py-12 text-center text-sm text-slate-400 dark:border-slate-700">
      Loading…
    </p>
  ),
});

/**
 * Client-side mirror of the server's `isEmailAllowed`, used only for UX (which
 * screen to show). The authoritative check lives server-side in `getUserClient`
 * — this never grants access on its own, it just avoids rendering the app for a
 * user the server would reject anyway.
 */
function emailAllowedClient(config: PublicAuthConfig, email?: string | null): boolean {
  if (!config.singleUserMode) return true;
  if (!config.allowedEmail) return false;
  return (email ?? "").trim().toLowerCase() === config.allowedEmail.trim().toLowerCase();
}

export default function HomeClient({ authConfig }: { authConfig: PublicAuthConfig }) {
  const [session, setSession] = useState<Session | null>(null);
  const [authReady, setAuthReady] = useState(false);

  const [entries, setEntries] = useState<LogEntry[]>([]);
  const [selectedDay, setSelectedDay] = useState<string>(() => todayKey());
  const [logLoading, setLogLoading] = useState(true);
  const [logError, setLogError] = useState<string | null>(null);
  const [dailyGoal, setDailyGoal] = useState<number | null>(null);
  const [plan, setPlan] = useState<StoredPlan | null>(null);
  const [weights, setWeights] = useState<WeightEntry[]>([]);
  const [fasting, setFasting] = useState<FastingState>(defaultFasting());

  // A signed-in user is "authorized" only if they pass the single-user gate.
  const authorized = !!session && emailAllowedClient(authConfig, session.user.email);

  // Always open at the top of the page, ignoring the browser's scroll restoration.
  useEffect(() => {
    if ("scrollRestoration" in history) history.scrollRestoration = "manual";
    window.scrollTo(0, 0);
  }, []);

  // Track the auth session.
  useEffect(() => {
    const supabase = getBrowserSupabase();
    const resetUserData = () => {
      setEntries([]);
      setDailyGoal(null);
      setPlan(null);
      setWeights([]);
      setFasting(defaultFasting());
    };
    supabase.auth.getSession().then(({ data }) => {
      const isAuthorized =
        !!data.session && emailAllowedClient(authConfig, data.session.user.email);
      if (isAuthorized) {
        setLogLoading(true);
      } else {
        resetUserData();
      }
      setSession(data.session);
      setAuthReady(true);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_event, s) => {
      const isAuthorized = !!s && emailAllowedClient(authConfig, s.user.email);
      if (isAuthorized) {
        setLogLoading(true);
      } else {
        resetUserData();
      }
      setSession(s);
    });
    return () => sub.subscription.unsubscribe();
  }, [authConfig]);

  // Load the log + goal whenever an authorized user is signed in.
  useEffect(() => {
    if (!session || !authorized) {
      return;
    }
    fetchLog()
      .then(setEntries)
      .catch((err: Error) => setLogError(err.message))
      .finally(() => setLogLoading(false));
    fetchSettings()
      .then((s) => {
        setDailyGoal(s.dailyGoal);
        setPlan(s.plan);
        setFasting(s.fasting ?? defaultFasting());
      })
      .catch(() => {});
    fetchWeights()
      .then(setWeights)
      .catch(() => {});
  }, [session, authorized]);

  function handlePlanSaved(stored: StoredPlan) {
    setPlan(stored);
    setDailyGoal(stored.result.dailyCalories);
  }

  async function handleFastingChange(next: FastingState) {
    const prev = fasting;
    setFasting(next); // optimistic
    try {
      await saveSettings({ fasting: next });
    } catch (err) {
      setFasting(prev);
      setLogError(err instanceof Error ? err.message : "Could not save fasting.");
    }
  }

  async function handleAddWeight(weightKg: number) {
    const saved = await addWeight(weightKg, todayKey());
    setWeights((prev) => {
      const others = prev.filter((w) => w.recordedOn !== saved.recordedOn);
      return [...others, saved].sort((a, b) =>
        a.recordedOn < b.recordedOn ? -1 : a.recordedOn > b.recordedOn ? 1 : 0
      );
    });
  }

  async function handleRemoveWeight(id: string) {
    const prev = weights;
    setWeights((cur) => cur.filter((w) => w.id !== id)); // optimistic
    try {
      await removeWeight(id);
    } catch (err) {
      setWeights(prev);
      setLogError(err instanceof Error ? err.message : "Could not remove the check-in.");
    }
  }

  async function handleSaveGoal(goal: number | null) {
    await saveSettings({ dailyGoal: goal });
    setDailyGoal(goal);
  }

  async function handleAddToLog(r: AnalysisResult) {
    const today = todayKey();
    const addedAt = selectedDay === today ? undefined : timestampForDayKey(selectedDay);
    const saved = await addLogEntry(r, addedAt);
    setEntries((prev) => [...prev, saved]);
  }

  async function handleManualAdd(foodName: string, calories: number) {
    const today = todayKey();
    const addedAt = selectedDay === today ? undefined : timestampForDayKey(selectedDay);
    const saved = await addManualEntry(foodName, calories, addedAt);
    setEntries((prev) => [...prev, saved]);
  }

  async function handleUpdate(
    id: string,
    patch: { foodName: string; calories: number; nutrition: Nutrition }
  ) {
    const saved = await updateLogEntry(id, patch);
    setEntries((prev) => prev.map((e) => (e.id === id ? saved : e)));
  }

  async function handleRemove(id: string) {
    const prev = entries;
    setEntries((cur) => cur.filter((e) => e.id !== id)); // optimistic
    setLogError(null);
    try {
      await removeLogEntry(id);
    } catch (err) {
      setEntries(prev);
      setLogError(err instanceof Error ? err.message : "Could not remove.");
    }
  }

  async function handleClearDay(key: string) {
    const dayItems = entriesForDay(entries, key);
    if (dayItems.length === 0) return;
    const prev = entries;
    const ids = new Set(dayItems.map((e) => e.id));
    setEntries((cur) => cur.filter((e) => !ids.has(e.id))); // optimistic
    setLogError(null);
    try {
      await Promise.all(dayItems.map((e) => removeLogEntry(e.id)));
    } catch (err) {
      setEntries(prev);
      setLogError(err instanceof Error ? err.message : "Could not clear the day.");
    }
  }

  async function handleSignOut() {
    await getBrowserSupabase().auth.signOut();
    setSession(null);
  }

  return (
    <main className="mx-auto max-w-2xl px-4 py-8 sm:py-12">
      <header className="mb-7 pr-24">
        <p className="ui-eyebrow mb-2 text-brand-600 dark:text-brand-500">
          Your daily food companion
        </p>
        <h1 className="text-3xl font-bold tracking-[-0.03em] text-slate-900 sm:text-4xl dark:text-slate-100">
          FoodCal
        </h1>
        <p className="mt-2 max-w-md text-sm leading-6 text-slate-500 dark:text-slate-400">
          Calorie estimates for Indian food — by name or photo.
        </p>
      </header>

      {!authReady ? (
        <div>
          <AuthForm
            signupEnabled={authConfig.signupEnabled}
            singleUserMode={authConfig.singleUserMode}
            allowedEmail={authConfig.allowedEmail}
          />
        </div>
      ) : !session ? (
        <div>
          <AuthForm
            signupEnabled={authConfig.signupEnabled}
            singleUserMode={authConfig.singleUserMode}
            allowedEmail={authConfig.allowedEmail}
          />
        </div>
      ) : !authorized ? (
        <div className="ui-card p-6 text-center">
          <h2 className="mb-1 text-lg font-semibold text-slate-900 dark:text-slate-100">
            Access restricted
          </h2>
          <p className="mb-4 text-sm text-slate-500 dark:text-slate-400">
            This is a private deployment. The account{" "}
            <span className="font-medium">{session.user.email}</span> isn&apos;t
            authorized to use it.
          </p>
          <button type="button" onClick={handleSignOut} className="ui-primary">
            Sign out
          </button>
        </div>
      ) : (
        <AuthenticatedApp
          email={session.user.email}
          entries={entries}
          weights={weights}
          plan={plan}
          dailyGoal={dailyGoal}
          fasting={fasting}
          selectedDay={selectedDay}
          logLoading={logLoading}
          logError={logError}
          onSignOut={handleSignOut}
          onPlanSaved={handlePlanSaved}
          onAddWeight={handleAddWeight}
          onRemoveWeight={handleRemoveWeight}
          onSelectDay={setSelectedDay}
          onAddToLog={handleAddToLog}
          onManualAdd={handleManualAdd}
          onSaveGoal={handleSaveGoal}
          onFastingChange={handleFastingChange}
          onRemove={handleRemove}
          onUpdate={handleUpdate}
          onClearDay={handleClearDay}
        />
      )}

      <footer className="mt-8 text-center text-xs text-slate-400">
        Calorie figures are AI estimates and may not be exact.
      </footer>
    </main>
  );
}
