import { useSyncExternalStore } from "react";
import type { CustomList, ProgressState } from "./types";

const KEY = "zoszyt-progress-v1";

const serverProgress: ProgressState = { mistakes: {}, known: [], lists: [] };

export const emptyProgress = (): ProgressState => ({
  mistakes: {},
  known: [],
  lists: [],
});

let snapshot: ProgressState = serverProgress;
let loaded = false;
const listeners = new Set<() => void>();

function emit() {
  listeners.forEach((listener) => listener());
}

function readProgress(): ProgressState {
  if (!loaded) {
    snapshot = loadProgress();
    loaded = true;
  }
  return snapshot;
}

export function useStoredProgress() {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    readProgress,
    () => serverProgress,
  );
}

export function writeProgress(next: ProgressState) {
  snapshot = next;
  loaded = true;
  saveProgress(next);
  emit();
}

export function loadProgress(): ProgressState {
  if (typeof window === "undefined") return emptyProgress();
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return emptyProgress();
    const parsed = JSON.parse(raw) as Partial<ProgressState>;
    return {
      mistakes: parsed.mistakes ?? {},
      known: Array.isArray(parsed.known) ? parsed.known : [],
      lists: Array.isArray(parsed.lists) ? parsed.lists : [],
    };
  } catch {
    return emptyProgress();
  }
}

export function saveProgress(state: ProgressState) {
  window.localStorage.setItem(KEY, JSON.stringify(state));
}

export function parseCustomList(text: string): CustomList["rows"] {
  const rows: CustomList["rows"] = [];
  for (const line of text.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const parts = trimmed
      .split(/\t|\s*[|;]\s*/)
      .map((part) => part.trim())
      .filter(Boolean);
    if (parts.length < 3) continue;
    rows.push({
      c1: parts[0],
      c2: parts[1],
      uk: parts.slice(2).join(" | "),
    });
  }
  return rows;
}
