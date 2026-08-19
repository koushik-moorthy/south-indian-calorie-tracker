"use client";

import { useEffect, useRef, useState } from "react";
import type { AnalysisResult } from "@/lib/types";
import { analyzeText } from "@/lib/api";
import ResultCard from "./ResultCard";

interface Props {
  onAddToLog: (result: AnalysisResult) => Promise<void>;
}

export default function TextInputForm({ onAddToLog }: Props) {
  const [food, setFood] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [adding, setAdding] = useState(false);
  const resultRef = useRef<HTMLDivElement>(null);

  // When a fresh analysis arrives, scroll the result into view so it's clear
  // the response is ready (it can render below the fold on long pages / mobile).
  useEffect(() => {
    if (result) {
      resultRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, [result]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    const trimmed = food.trim();
    if (!trimmed) {
      setError("Please enter a food name.");
      return;
    }

    setLoading(true);
    try {
      setResult(await analyzeText(trimmed));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }

  async function handleAdd(scaled: AnalysisResult) {
    setError(null);
    setAdding(true);
    try {
      await onAddToLog(scaled);
      setResult(null);
      setFood("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not add to your log.");
    } finally {
      setAdding(false);
    }
  }

  return (
    <div className="space-y-3">
      <form onSubmit={handleSubmit} className="space-y-3">
        <label
          htmlFor="food"
          className="ui-eyebrow block text-brand-600 dark:text-brand-500"
        >
          Food Name
        </label>
        <input
          id="food"
          type="text"
          value={food}
          onChange={(e) => setFood(e.target.value)}
          placeholder="e.g. 2 idlis, 1 masala dosa, 3 chapatis"
          className="ui-input"
          autoComplete="off"
        />
        <button
          type="submit"
          disabled={loading}
          aria-busy={loading}
          className="ui-primary w-full"
        >
          {loading ? "Analyzing…" : "Analyze Food"}
        </button>
        {error && (
          <p role="alert" className="text-sm text-red-600 dark:text-red-400">
            {error}
          </p>
        )}
      </form>

      {result && (
          <div ref={resultRef} className="scroll-mt-4 pt-1" aria-live="polite">
            <ResultCard result={result} onAdd={handleAdd} saving={adding} />
          </div>
      )}
    </div>
  );
}
