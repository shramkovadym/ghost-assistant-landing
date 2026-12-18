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
      runs: parsed.runs ?? {},
    };
  } catch {
    return emptyProgress();
  }
}

export function saveProgress(state: ProgressState) {
  window.localStorage.setItem(KEY, JSON.stringify(state));
}

export function applyGrade(
  state: ProgressState,
  ids: string[],
  correct: boolean,
  review: boolean,
): ProgressState {
  const mistakes = { ...state.mistakes };
  const runs = { ...(state.runs ?? {}) };
  for (const id of ids) {
    if (!correct) {
      mistakes[id] = (mistakes[id] ?? 0) + 1;
      runs[id] = 0;
      continue;
    }
    const nextRun = (runs[id] ?? 0) + 1;
    const ready = review || nextRun >= 2;
    if (!ready) {
      runs[id] = nextRun;
      continue;
    }
    const count = mistakes[id] ?? 0;
    if (count <= 1) delete mistakes[id];
    else mistakes[id] = count - 1;
    runs[id] = 0;
  }
  return { ...state, mistakes, runs };
}

const MITUNYA_KEY = "zoszyt-mitunya";
const SESSION_KEY = "zoszyt-session-v1";

export type SessionMark = { coffee: number; run: number; best: number };

const emptySession: SessionMark = { coffee: 0, run: 0, best: 0 };
let sessionSnapshot: SessionMark = emptySession;
let sessionLoaded = false;
const sessionListeners = new Set<() => void>();

function emitSession() {
  sessionListeners.forEach((listener) => listener());
}

function readSession(): SessionMark {
  if (sessionLoaded) return sessionSnapshot;
  sessionLoaded = true;
  if (typeof window === "undefined") return sessionSnapshot;
  try {
    const raw = window.sessionStorage.getItem(SESSION_KEY);
    if (!raw) return sessionSnapshot;
    const parsed = JSON.parse(raw) as Partial<SessionMark>;
    sessionSnapshot = {
      coffee: Number(parsed.coffee) || 0,
      run: Number(parsed.run) || 0,
      best: Number(parsed.best) || 0,
    };
  } catch {
    sessionSnapshot = emptySession;
  }
  return sessionSnapshot;
}

function writeSession(next: SessionMark) {
  sessionSnapshot = next;
  sessionLoaded = true;
  window.sessionStorage.setItem(SESSION_KEY, JSON.stringify(next));
  emitSession();
}

export function useSession() {
  return useSyncExternalStore(
    (listener) => {
      sessionListeners.add(listener);
      return () => sessionListeners.delete(listener);
    },
    readSession,
    () => emptySession,
  );
}

export function noteSessionAnswer(correct: boolean) {
  const current = readSession();
  const run = correct ? current.run + 1 : 0;
  const next = {
    coffee: current.coffee + (correct ? 1 : 0),
    run,
    best: Math.max(current.best, run),
  };
  writeSession(next);
  return next;
}

export function addCoffee() {
  const current = readSession();
  const next = { ...current, coffee: current.coffee + 1 };
  writeSession(next);
  return next;
}

let mitunyaSnapshot = true;
let mitunyaLoaded = false;
const mitunyaListeners = new Set<() => void>();

function readMitunya() {
  if (mitunyaLoaded) return mitunyaSnapshot;
  mitunyaLoaded = true;
  if (typeof window === "undefined") return mitunyaSnapshot;
  mitunyaSnapshot = window.localStorage.getItem(MITUNYA_KEY) !== "0";
  return mitunyaSnapshot;
}

export function useMitunya() {
  const on = useSyncExternalStore(
    (listener) => {
      mitunyaListeners.add(listener);
      return () => mitunyaListeners.delete(listener);
    },
    readMitunya,
    () => true,
  );
  function setOn(next: boolean) {
    mitunyaSnapshot = next;
    mitunyaLoaded = true;
    window.localStorage.setItem(MITUNYA_KEY, next ? "1" : "0");
    mitunyaListeners.forEach((listener) => listener());
  }
  return [on, setOn] as const;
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
