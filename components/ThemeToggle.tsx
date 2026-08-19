"use client";

import { useSyncExternalStore } from "react";

const STORAGE_KEY = "sictracker:theme";
const THEME_CHANGE_EVENT = "sictracker:themechange";

function subscribeToThemeChanges(onStoreChange: () => void) {
  window.addEventListener(THEME_CHANGE_EVENT, onStoreChange);
  return () => window.removeEventListener(THEME_CHANGE_EVENT, onStoreChange);
}

function getThemeSnapshot(): "light" | "dark" {
  return document.documentElement.classList.contains("dark") ? "dark" : "light";
}

function getServerThemeSnapshot(): "light" {
  return "light";
}

function getMountedSnapshot() {
  return true;
}

function getServerMountedSnapshot() {
  return false;
}

export default function ThemeToggle() {
  const theme = useSyncExternalStore(
    subscribeToThemeChanges,
    getThemeSnapshot,
    getServerThemeSnapshot
  );
  const mounted = useSyncExternalStore(
    subscribeToThemeChanges,
    getMountedSnapshot,
    getServerMountedSnapshot
  );

  function toggle() {
    const next = theme === "dark" ? "light" : "dark";
    document.documentElement.classList.toggle("dark", next === "dark");
    window.dispatchEvent(new Event(THEME_CHANGE_EVENT));
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // ignore storage errors
    }
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}
      title={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}
      className="ui-icon-button fixed right-4 top-4 z-50 rounded-full bg-white text-lg shadow-sm dark:bg-slate-800"
    >
      {/* Avoid hydration mismatch: render a neutral icon until mounted. */}
      <span suppressHydrationWarning>
        {mounted ? (theme === "dark" ? "☀️" : "🌙") : "🌓"}
      </span>
    </button>
  );
}
