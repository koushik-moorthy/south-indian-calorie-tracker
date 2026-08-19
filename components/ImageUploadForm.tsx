"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { AnalysisResult } from "@/lib/types";
import { analyzeImage } from "@/lib/api";
import CameraCapture from "@/components/CameraCapture";
import ResultCard from "@/components/ResultCard";

interface Props {
  onAddToLog: (result: AnalysisResult) => Promise<void>;
}

const ALLOWED_TYPES = ["image/jpeg", "image/jpg", "image/png", "image/webp"];
const MAX_BYTES = 10 * 1024 * 1024; // 10 MB

export default function ImageUploadForm({ onAddToLog }: Props) {
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const [mode, setMode] = useState<"upload" | "camera">("upload");
  const [note, setNote] = useState("");
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [adding, setAdding] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const previewUrlRef = useRef<string | null>(null);
  const resultRef = useRef<HTMLDivElement>(null);

  // When a fresh analysis arrives, scroll the result into view so it's clear
  // the response is ready (it can render below the fold on long pages / mobile).
  useEffect(() => {
    if (result) {
      resultRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, [result]);

  // Validate a candidate file (from upload, paste, or drop) and set preview.
  const acceptFile = useCallback((selected: File | null) => {
    setError(null);

    // Revoke any previous object URL to avoid leaks.
    if (previewUrlRef.current) {
      URL.revokeObjectURL(previewUrlRef.current);
      previewUrlRef.current = null;
    }

    if (!selected) {
      setFile(null);
      setPreviewUrl(null);
      return;
    }

    if (!ALLOWED_TYPES.includes(selected.type)) {
      setFile(null);
      setPreviewUrl(null);
      setError("Unsupported image type. Use JPG, PNG, or WEBP.");
      return;
    }

    if (selected.size > MAX_BYTES) {
      setFile(null);
      setPreviewUrl(null);
      setError("Image is too large. Maximum size is 10 MB.");
      return;
    }

    const url = URL.createObjectURL(selected);
    previewUrlRef.current = url;
    setFile(selected);
    setPreviewUrl(url);
  }, []);

  // Allow pasting an image from the clipboard anywhere on the page.
  useEffect(() => {
    function onPaste(e: ClipboardEvent) {
      const items = e.clipboardData?.items;
      if (!items) return;
      for (const item of items) {
        if (item.type.startsWith("image/")) {
          const pasted = item.getAsFile();
          if (pasted) {
            e.preventDefault();
            acceptFile(pasted);
          }
          break;
        }
      }
    }
    window.addEventListener("paste", onPaste);
    return () => window.removeEventListener("paste", onPaste);
  }, [acceptFile]);

  // Clean up the object URL when the component unmounts.
  useEffect(() => {
    return () => {
      if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current);
    };
  }, []);

  function handleDrop(e: React.DragEvent) {
    e.preventDefault();
    setDragging(false);
    const dropped = e.dataTransfer.files?.[0] ?? null;
    acceptFile(dropped);
  }

  async function handleAnalyze() {
    setError(null);
    if (!file) {
      setError("Please select, paste, or drop an image.");
      return;
    }

    setLoading(true);
    try {
      setResult(await analyzeImage(file, note));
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
      // Reset for the next item.
      setResult(null);
      setNote("");
      acceptFile(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not add to your log.");
    } finally {
      setAdding(false);
    }
  }

  return (
    <div className="space-y-3">
      <span className="ui-eyebrow block text-brand-600 dark:text-brand-500">
        Add Food Image
      </span>

      <div className="grid grid-cols-2 gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-800">
        <button
          type="button"
          onClick={() => setMode("upload")}
          className={`min-h-10 rounded-md px-3 py-1.5 text-sm font-medium transition-[background-color,color,box-shadow,transform] active:scale-[0.99] ${
            mode === "upload"
              ? "bg-white text-slate-900 shadow-sm dark:bg-slate-700 dark:text-white"
              : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200"
          }`}
        >
          Upload
        </button>
        <button
          type="button"
          onClick={() => setMode("camera")}
          className={`min-h-10 rounded-md px-3 py-1.5 text-sm font-medium transition-[background-color,color,box-shadow,transform] active:scale-[0.99] ${
            mode === "camera"
              ? "bg-white text-slate-900 shadow-sm dark:bg-slate-700 dark:text-white"
              : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200"
          }`}
        >
          Camera
        </button>
      </div>

      {mode === "upload" ? (
        <>
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={handleDrop}
            onClick={() => inputRef.current?.click()}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") inputRef.current?.click();
            }}
            className={`flex cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed px-4 py-7 text-center transition-[border-color,background-color,transform] duration-200 hover:-translate-y-px focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:focus-visible:ring-offset-slate-900 ${
              dragging
                ? "border-brand-500 bg-brand-50 dark:bg-brand-500/10"
                : "border-slate-300 hover:border-brand-400 hover:bg-slate-50 dark:border-slate-700 dark:hover:border-brand-500 dark:hover:bg-slate-800"
            }`}
          >
            <span className="text-sm font-medium text-brand-700 dark:text-brand-500">
              Click to choose a file
            </span>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              or drag &amp; drop, or paste with{" "}
              <kbd className="rounded border border-slate-300 bg-white px-1 font-sans dark:border-slate-600 dark:bg-slate-700">
                ⌘/Ctrl + V
              </kbd>
            </span>
            <span className="text-xs text-slate-400">JPG, PNG, WEBP · max 10 MB</span>
          </div>

          <input
            ref={inputRef}
            type="file"
            accept="image/jpeg,image/jpg,image/png,image/webp"
            onChange={(e) => acceptFile(e.target.files?.[0] ?? null)}
            className="hidden"
          />
        </>
      ) : (
        <CameraCapture onCapture={acceptFile} />
      )}

      {previewUrl && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={previewUrl}
          alt="Selected food preview"
          className="max-h-56 w-full rounded-xl border border-slate-200 object-contain dark:border-slate-700"
        />
      )}

      <input
        type="text"
        value={note}
        onChange={(e) => setNote(e.target.value)}
        placeholder="What's in the photo? (optional, e.g. homemade, extra ghee)"
        autoComplete="off"
        maxLength={300}
        className="ui-input text-sm"
      />

      <button
        type="button"
        onClick={handleAnalyze}
        disabled={loading || !file}
        aria-busy={loading}
        className="ui-primary w-full"
      >
        {loading ? "Analyzing…" : "Analyze Image"}
      </button>

      {error && (
        <p role="alert" className="text-sm text-red-600 dark:text-red-400">
          {error}
        </p>
      )}

      {result && (
          <div ref={resultRef} className="scroll-mt-4 pt-1" aria-live="polite">
            <ResultCard result={result} onAdd={handleAdd} saving={adding} />
          </div>
      )}
    </div>
  );
}
