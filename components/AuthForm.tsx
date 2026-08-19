"use client";

import { useState } from "react";
import { getBrowserSupabase } from "@/lib/supabaseBrowser";

interface Props {
  /** When false, account creation is hidden and refused (single-user mode). */
  signupEnabled?: boolean;
  /** Whether the app is locked to a single user (affects the helper text). */
  singleUserMode?: boolean;
  /** Allowed email to hint on the sign-in screen, if any. */
  allowedEmail?: string | null;
}

export default function AuthForm({
  signupEnabled = true,
  singleUserMode = false,
  allowedEmail = null,
}: Props) {
  // In single-user mode signup is disabled, so we can only ever sign in.
  const allowSignup = signupEnabled !== false;
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // If signup is allowed but state somehow lands on "signup", treat it as such;
  // when signup is disabled we always operate in sign-in mode.
  const effectiveMode = allowSignup ? mode : "signin";

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    const mail = email.trim();
    if (!mail || !password) {
      setError("Enter your email and password.");
      return;
    }
    // Defense in depth: never run the signup path when it's disabled.
    if (effectiveMode === "signup" && !allowSignup) {
      setError("Sign-ups are disabled.");
      return;
    }
    if (effectiveMode === "signup" && password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }

    setLoading(true);
    const supabase = getBrowserSupabase();
    try {
      if (effectiveMode === "signup") {
        const { error: signUpError } = await supabase.auth.signUp({
          email: mail,
          password,
        });
        if (signUpError) throw signUpError;
        // Accounts are auto-confirmed, so sign in immediately for a session.
        const { error: signInError } = await supabase.auth.signInWithPassword({
          email: mail,
          password,
        });
        if (signInError) throw signInError;
      } else {
        const { error: signInError } = await supabase.auth.signInWithPassword({
          email: mail,
          password,
        });
        if (signInError) throw signInError;
      }
      // The parent listens to onAuthStateChange and will swap in the app.
    } catch (err) {
      setError(err instanceof Error ? err.message : "Authentication failed.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="ui-card p-6">
      <div>
        <p className="ui-eyebrow mb-2 text-brand-600 dark:text-brand-500">
          {effectiveMode === "signin" ? "Welcome back" : "Get started"}
        </p>
        <h2 className="ui-title mb-1">
          {effectiveMode === "signin" ? "Sign in" : "Create your account"}
        </h2>
      </div>
      <p className="mb-4 mt-1 text-sm text-slate-500 dark:text-slate-400">
        {effectiveMode === "signin"
          ? "Sign in to track your daily calories."
          : "Sign up to save your API key, model, and daily log securely."}
      </p>

      <form onSubmit={handleSubmit} className="space-y-3">
        <div>
          <label
            htmlFor="email"
            className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-300"
          >
            Email
          </label>
          <input
            id="email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="ui-input"
          />
        </div>
        <div>
          <label
            htmlFor="password"
            className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-300"
          >
            Password
          </label>
          <input
            id="password"
            type="password"
            autoComplete={
              effectiveMode === "signin" ? "current-password" : "new-password"
            }
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="ui-input"
          />
        </div>

        <button
          type="submit"
          disabled={loading}
          aria-busy={loading}
          className="ui-primary w-full"
        >
          {loading
            ? "Please wait…"
            : effectiveMode === "signin"
              ? "Sign in"
              : "Create account"}
        </button>

        {error && (
          <p role="alert" className="text-sm text-red-600 dark:text-red-400">
            {error}
          </p>
        )}
      </form>

      {allowSignup ? (
        <p className="mt-4 text-center text-sm text-slate-500 dark:text-slate-400">
          {effectiveMode === "signin" ? "New here? " : "Already have an account? "}
          <button
            type="button"
            onClick={() => {
              setMode(effectiveMode === "signin" ? "signup" : "signin");
              setError(null);
            }}
            className="min-h-10 px-1 font-semibold text-brand-700 transition-colors hover:underline dark:text-brand-400"
          >
            {effectiveMode === "signin" ? "Create an account" : "Sign in"}
          </button>
        </p>
      ) : (
        <p className="mt-4 text-center text-sm text-slate-500 dark:text-slate-400">
          {singleUserMode
            ? "This is a private deployment — sign-ups are disabled."
            : "Sign-ups are disabled."}
          {singleUserMode && allowedEmail ? (
            <>
              {" "}
              Sign in as <span className="font-medium">{allowedEmail}</span>.
            </>
          ) : null}
        </p>
      )}
    </div>
  );
}
