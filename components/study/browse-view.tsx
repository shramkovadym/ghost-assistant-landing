"use client";

import { useMemo, useState, type ReactNode } from "react";
import type { StudyItem } from "@/lib/german/types";
import { caseTone, matchesQuery } from "@/lib/german/text";

const LETTERS = "AÄBCDEFGHIJKLMNOÖPQRSTUÜVWXYZ".split("");
const PAGE = 24;

function orderedLetters(items: StudyItem[]) {
  const present = new Set(items.map((item) => item.letter));
  const known = LETTERS.filter((letter) => present.has(letter));
  const rest = [...present].filter((letter) => !LETTERS.includes(letter)).sort((a, b) => a.localeCompare(b, "de"));
  return [...known, ...rest];
}

function prepChoices(items: StudyItem[]) {
  const counts = new Map<string, number>();
  for (const item of items) {
    const keys = item.preps.length ? item.preps : item.prep && item.kase ? [`${item.prep} + ${item.kase}`] : [];
    for (const key of keys) counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  return [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "de"));
}

export function BrowseView({
  items,
  kind,
  known,
  onToggleKnown,
}: {
  items: StudyItem[];
  kind: "verb" | "nvv";
  known: Set<string>;
  onToggleKnown: (id: string) => void;
}) {
  const [query, setQuery] = useState("");
  const [letter, setLetter] = useState("all");
  const [prep, setPrep] = useState("all");
  const [kase, setKase] = useState("all");
  const [freshOnly, setFreshOnly] = useState(false);
  const [shown, setShown] = useState(PAGE);

  const letters = useMemo(() => orderedLetters(items), [items]);
  const preps = useMemo(() => prepChoices(items), [items]);

  const filtered = useMemo(() => {
    return items.filter((item) => {
      if (letter !== "all" && item.letter !== letter) return false;
      if (kase !== "all" && item.kase !== kase) return false;
      if (prep !== "all" && !item.preps.includes(prep) && `${item.prep} + ${item.kase}` !== prep) return false;
      if (freshOnly && known.has(item.id)) return false;
      return matchesQuery(item, query);
    });
  }, [freshOnly, items, kase, known, letter, prep, query]);

  const groups = useMemo(() => {
    const map = new Map<string, StudyItem[]>();
    for (const item of filtered) {
      const key = item.title;
      const list = map.get(key);
      if (list) list.push(item);
      else map.set(key, [item]);
    }
    return [...map.entries()];
  }, [filtered]);

  const visible = groups.slice(0, shown);
  const noun = kind === "verb";

  return (
    <div>
      <label className="block">
        <span className="sr-only">Пошук</span>
        <input
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setShown(PAGE);
          }}
          type="search"
          placeholder={noun ? "Дієслово, прийменник або переклад" : "Іменник, фраза або переклад"}
          className="study-input"
        />
      </label>

      <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
        <FilterChip active={letter === "all"} onClick={() => { setLetter("all"); setShown(PAGE); }}>
          Усі
        </FilterChip>
        {letters.map((item) => (
          <FilterChip
            key={item}
            active={letter === item}
            onClick={() => { setLetter(item); setShown(PAGE); }}
          >
            {item}
          </FilterChip>
        ))}
      </div>

      <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
        <FilterChip active={prep === "all"} onClick={() => { setPrep("all"); setShown(PAGE); }}>
          Усі прийменники
        </FilterChip>
        {preps.slice(0, 18).map(([name, count]) => (
          <FilterChip key={name} active={prep === name} onClick={() => { setPrep(name); setShown(PAGE); }}>
            {name}
            <span className="study-count">{count}</span>
          </FilterChip>
        ))}
      </div>

      {noun ? (
        <div className="mt-3 flex flex-wrap gap-2">
          {["all", "Akk", "Dat", "Nom"].map((name) => (
            <FilterChip key={name} active={kase === name} onClick={() => { setKase(name); setShown(PAGE); }}>
              {name === "all" ? "Усі відмінки" : name}
            </FilterChip>
          ))}
        </div>
      ) : null}

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-sm">
        <p className="study-muted">
          {groups.length === 0
            ? "Нічого не знайшлось. Спробуй інше слово."
            : noun
              ? `${filtered.length} пар · ${groups.length} дієслів`
              : `${filtered.length} сполучень · ${groups.length} іменників`}
        </p>
        <label className="inline-flex items-center gap-2">
          <input
            type="checkbox"
            checked={freshOnly}
            onChange={(event) => {
              setFreshOnly(event.target.checked);
              setShown(PAGE);
            }}
          />
          Лише ті, що ще вчу
        </label>
      </div>

      <div className="mt-4 grid gap-3">
        {visible.map(([title, rows]) => (
          <article key={title} className="study-card">
            <h2 className="de text-[1.35rem] leading-tight">{title}</h2>
            <ul className="mt-3 grid gap-3">
              {rows.map((row) => {
                const learned = known.has(row.id);
                return (
                  <li key={row.id} className={learned ? "opacity-60" : undefined}>
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        {noun ? (
                          <span className={`study-pill ${caseTone(row.kase)}`}>{row.col2}</span>
                        ) : (
                          <p className="de text-[1.05rem] leading-snug">{row.phrase}</p>
                        )}
                        <p className="mt-1.5 text-[15px] leading-snug">{row.col3}</p>
                        {row.example && noun ? (
                          <p className="de mt-2 text-[15px] leading-relaxed text-[var(--study-ink)]">{row.example}</p>
                        ) : null}
                        {row.exampleUk && noun ? (
                          <p className="study-muted mt-0.5 text-sm">{row.exampleUk}</p>
                        ) : null}
                        {!noun && row.col2 !== row.phrase ? (
                          <p className="study-muted mt-1 text-sm">Керування: {row.col2}</p>
                        ) : null}
                      </div>
                      <button
                        type="button"
                        className={learned ? "study-ghost is-on" : "study-ghost"}
                        aria-pressed={learned}
                        onClick={() => onToggleKnown(row.id)}
                      >
                        {learned ? "Знаю" : "Вчу"}
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          </article>
        ))}
      </div>

      {shown < groups.length ? (
        <button
          type="button"
          className="study-secondary mt-4 w-full"
          onClick={() => setShown((value) => value + PAGE)}
        >
          Показати ще {Math.min(PAGE, groups.length - shown)}
        </button>
      ) : null}
    </div>
  );
}

function FilterChip({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button type="button" onClick={onClick} className={active ? "study-chip is-on" : "study-chip"} aria-pressed={active}>
      {children}
    </button>
  );
}
