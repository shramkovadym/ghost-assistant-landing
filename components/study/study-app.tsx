"use client";

import { useMemo, useState, useSyncExternalStore } from "react";
import { BrowseView } from "@/components/study/browse-view";
import { ListsView } from "@/components/study/lists-view";
import { PracticeView } from "@/components/study/practice-view";
import { collocationItems, verbItems } from "@/lib/german/items";
import { applyGrade, useMitunya, useSession, useStoredProgress, writeProgress } from "@/lib/german/progress";
import type { CustomList } from "@/lib/german/types";

type View = "verbs" | "nvv" | "practice" | "lists";

const VIEWS: { id: View; label: string; short: string }[] = [
  { id: "verbs", label: "Дієслова", short: "Дієслова" },
  { id: "nvv", label: "Сполучення", short: "Сполучення" },
  { id: "practice", label: "Практика", short: "Практика" },
  { id: "lists", label: "Мої списки", short: "Списки" },
];

const themeListeners = new Set<() => void>();

function readTheme(): "light" | "dark" {
  const saved = window.localStorage.getItem("zoszyt-theme");
  if (saved === "dark" || saved === "light") return saved;
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

function useTheme() {
  const theme = useSyncExternalStore(
    (listener) => {
      themeListeners.add(listener);
      return () => themeListeners.delete(listener);
    },
    readTheme,
    () => "light" as const,
  );
  function setTheme(next: "light" | "dark") {
    window.localStorage.setItem("zoszyt-theme", next);
    themeListeners.forEach((listener) => listener());
  }
  return [theme, setTheme] as const;
}

export function StudyApp() {
  const [view, setView] = useState<View>("verbs");
  const [theme, setTheme] = useTheme();
  const [mitunya, setMitunya] = useMitunya();
  const session = useSession();
  const progress = useStoredProgress();
  const known = useMemo(() => new Set(progress.known), [progress.known]);
  const mistakeIds = useMemo(
    () => Object.entries(progress.mistakes).filter(([, count]) => count > 0).map(([id]) => id),
    [progress.mistakes],
  );

  function write(next: Parameters<typeof writeProgress>[0]) {
    writeProgress(next);
  }

  function toggleKnown(id: string) {
    const has = progress.known.includes(id);
    write({
      ...progress,
      known: has ? progress.known.filter((item) => item !== id) : [...progress.known, id],
    });
  }

  function grade(ids: string[], correct: boolean, review: boolean) {
    write(applyGrade(progress, ids, correct, review));
  }

  function clearMistakes() {
    write({ ...progress, mistakes: {}, runs: {} });
  }

  function saveList(list: CustomList) {
    write({ ...progress, lists: [list, ...progress.lists] });
  }

  function deleteList(id: string) {
    write({ ...progress, lists: progress.lists.filter((list) => list.id !== id) });
  }

  function toggleTheme() {
    const next = theme === "light" ? "dark" : "light";
    setTheme(next);
    window.localStorage.setItem("zoszyt-theme", next);
  }

  return (
    <div className="study" data-theme={theme}>
      <div className="mx-auto min-h-screen max-w-3xl px-4 pb-28 pt-5 sm:px-6 md:pb-16">
        <header className="mb-5 flex items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <Mark />
            <div>
              <p className="text-xs uppercase tracking-[0.18em] text-[var(--study-clay)]">Для спокійних занять</p>
              <h1 className="de text-4xl leading-none">Зошит</h1>
              <p className="study-muted mt-1 max-w-sm text-sm leading-relaxed">
                Дієслова з прийменниками та іменникові сполучення. Без поспіху.
              </p>
            </div>
          </div>
          <div className="flex shrink-0 flex-col items-end gap-2">
            <button type="button" className="study-ghost" onClick={toggleTheme}>
              {theme === "light" ? "Темна" : "Світла"}
            </button>
            <label className="inline-flex items-center gap-2 text-sm">
              <input type="checkbox" checked={mitunya} onChange={(event) => setMitunya(event.target.checked)} />
              Режим Мітюні
            </label>
          </div>
        </header>

        <nav className="mb-5 hidden gap-2 sm:flex" aria-label="Розділи">
          {VIEWS.map((item) => (
            <button
              key={item.id}
              type="button"
              className={view === item.id ? "study-tab is-on" : "study-tab"}
              onClick={() => setView(item.id)}
            >
              {item.label}
            </button>
          ))}
        </nav>

        {view === "verbs" ? (
          <BrowseView items={verbItems} kind="verb" known={known} onToggleKnown={toggleKnown} />
        ) : null}
        {view === "nvv" ? (
          <BrowseView items={collocationItems} kind="nvv" known={known} onToggleKnown={toggleKnown} />
        ) : null}
        {view === "practice" ? (
          <PracticeView
            verbs={verbItems}
            collocations={collocationItems}
            lists={progress.lists}
            known={known}
            mistakeIds={mistakeIds}
            mitunya={mitunya}
            onGrade={grade}
            onClearMistakes={clearMistakes}
          />
        ) : null}
        {view === "lists" ? (
          <ListsView lists={progress.lists} onSave={saveList} onDelete={deleteList} />
        ) : null}

        <footer className="study-muted mt-10 text-xs leading-relaxed">
          {verbItems.length} дієслівних пар · {collocationItems.length} сполучень. Українські переклади й приклади написані
          для цього зошита, за списками Deutsch Perfekt і Deutschkurse Passau.
          {mistakeIds.length ? ` Помилок до повтору: ${mistakeIds.length}.` : ""}
          {session.coffee > 0 ? ` Кави за сесію: ${session.coffee}.` : ""}
          {mitunya && session.best >= 10 ? " Серія 10: Почесний Мітюня." : ""}
        </footer>
      </div>

      <nav className="study-bottom sm:hidden" aria-label="Розділи">
        {VIEWS.map((item) => (
          <button
            key={item.id}
            type="button"
            className={view === item.id ? "is-on" : undefined}
            onClick={() => setView(item.id)}
          >
            {item.short}
          </button>
        ))}
      </nav>
    </div>
  );
}

function Mark() {
  return (
    <svg width="44" height="44" viewBox="0 0 44 44" aria-hidden className="mt-1 shrink-0 text-[var(--study-ink)]">
      <rect x="1" y="1" width="42" height="42" rx="14" fill="currentColor" opacity="0.06" />
      <path d="M22 34c0-9 5-16 12-18-3 9-7 14-12 18z" fill="#2f6b4f" />
      <path d="M22 34c0-9-5-16-12-18 3 9 7 14 12 18z" fill="#c45c3e" />
      <path d="M22 34V12" stroke="currentColor" strokeWidth="1.6" />
    </svg>
  );
}
