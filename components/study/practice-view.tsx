"use client";

import { useEffect, useMemo, useState } from "react";
import { CastNote, MitunyaGag } from "@/components/study/cast-note";
import { castFor, nextGag, nextMiss, nextPraise, type CastLine, type Gag } from "@/lib/german/cheer";
import { customItems } from "@/lib/german/items";
import { addCoffee, noteSessionAnswer } from "@/lib/german/progress";
import type { CustomList, StudyItem } from "@/lib/german/types";
import { shuffle } from "@/lib/german/text";

type Mode = "prep" | "meaning" | "reverse" | "cloze" | "match";
type Size = 5 | 8 | 10 | 12 | "all";

type BoardCard = {
  cardId: string;
  itemId: string;
  text: string;
};

type QuizRound = {
  queue: StudyItem[];
  pool: StudyItem[];
  index: number;
  options: string[];
  choice: string | null;
  status: "idle" | "ok" | "no";
  correct: number;
  wrong: number;
  done: boolean;
};

type MatchRound = {
  columns: [BoardCard[], BoardCard[], BoardCard[]];
  items: StudyItem[];
  picked: Partial<Record<1 | 2 | 3, string>>;
  gone: string[];
  shaking: boolean;
  solved: number;
  wrong: number;
  hint: string;
  finished: boolean;
};

const SIZES: Size[] = [5, 8, 10, 12, "all"];

function answerKey(item: StudyItem, mode: Mode): string {
  if (mode === "prep") return item.col2;
  if (mode === "meaning") return item.col3;
  if (mode === "cloze") return item.col1;
  return item.kind === "verb" ? `${item.col1} ${item.col2}` : item.phrase;
}

function promptOf(item: StudyItem, mode: Mode): { kicker: string; title: string; note?: string } {
  if (mode === "prep") {
    return {
      kicker: item.kind === "verb" ? "Який прийменник і відмінок?" : "Яке керування?",
      title: item.col1,
      note: item.col3,
    };
  }
  if (mode === "meaning") {
    return {
      kicker: "Що це означає?",
      title: item.kind === "verb" ? `${item.col1} · ${item.col2}` : item.phrase,
    };
  }
  if (mode === "cloze") {
    return { kicker: "Яке слово сюди стає?", title: item.col2, note: item.col3 };
  }
  return { kicker: "Як це німецькою?", title: item.col3 };
}

function optionsFor(item: StudyItem, pool: StudyItem[], mode: Mode): string[] {
  const correct = answerKey(item, mode);
  const preferred =
    mode === "prep"
      ? pool.filter((entry) => entry.title === item.title && entry.id !== item.id).map((entry) => answerKey(entry, mode))
      : [];
  const rest = shuffle(pool.filter((entry) => entry.id !== item.id).map((entry) => answerKey(entry, mode)));
  const picked: string[] = [];
  for (const value of [...preferred, ...rest]) {
    if (picked.length >= 3) break;
    if (value && value !== correct && !picked.includes(value)) picked.push(value);
  }
  return shuffle([correct, ...picked]);
}

function takePool(items: StudyItem[], block: number | "mix", hideKnown: boolean, known: Set<string>) {
  const fresh = hideKnown ? items.filter((item) => !known.has(item.id)) : items;
  if (block === "mix") return fresh;
  return fresh.slice(block * 20, block * 20 + 20);
}

export function PracticeView({
  verbs,
  collocations,
  lists,
  known,
  mistakeIds,
  mitunya,
  onGrade,
  onClearMistakes,
}: {
  verbs: StudyItem[];
  collocations: StudyItem[];
  lists: CustomList[];
  known: Set<string>;
  mistakeIds: string[];
  mitunya: boolean;
  onGrade: (ids: string[], correct: boolean, review: boolean) => void;
  onClearMistakes: () => void;
}) {
  const [dataset, setDataset] = useState("verbs");
  const [mode, setMode] = useState<Mode>("prep");
  const [size, setSize] = useState<Size>(8);
  const [block, setBlock] = useState<number | "mix">("mix");
  const [hideKnown, setHideKnown] = useState(false);
  const [timerOn, setTimerOn] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [quiz, setQuiz] = useState<QuizRound | null>(null);
  const [match, setMatch] = useState<MatchRound | null>(null);
  const [cheer, setCheer] = useState<{ line: string; cast: CastLine | null; gag: Gag } | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);
  const review = dataset === "mistakes";

  const mistakeItems = useMemo(() => {
    const ids = new Set(mistakeIds);
    const custom = lists.flatMap((list) => customItems(list));
    return [...verbs, ...collocations, ...custom].filter((item) => ids.has(item.id));
  }, [collocations, lists, mistakeIds, verbs]);

  const source = useMemo(() => {
    if (dataset === "verbs") return verbs;
    if (dataset === "nvv") return collocations;
    if (dataset === "mistakes") return mistakeItems;
    const list = lists.find((entry) => entry.id === dataset);
    return list ? customItems(list) : [];
  }, [collocations, dataset, lists, mistakeItems, verbs]);

  const activeSource = source;
  const blockCount = Math.ceil(activeSource.length / 20);
  const headers =
    dataset === "nvv"
      ? ["Іменник", "Дієслово / керування", "Переклад"]
      : dataset === "verbs"
        ? ["Дієслово", "Прийменник і відмінок", "Переклад"]
        : ["Картка", "Пара", "Переклад"];

  useEffect(() => {
    if (!timerOn || (!quiz && !match)) return;
    const id = window.setInterval(() => setSeconds((value) => value + 1), 1000);
    return () => window.clearInterval(id);
  }, [match, quiz, timerOn]);

  useEffect(() => {
    if (!match?.shaking) return;
    const id = window.setTimeout(() => {
      setMatch((current) => (current ? { ...current, shaking: false, picked: {} } : current));
    }, 700);
    return () => window.clearTimeout(id);
  }, [match?.shaking]);

  function deal(nextMode = mode) {
    const pool = takePool(activeSource, block, hideKnown, known);
    if (!pool.length) {
      setQuiz(null);
      setMatch(null);
      return;
    }
    const ordered = shuffle(pool);
    setSeconds(0);
    setCheer(null);
    if (nextMode === "match") {
      const cap = block === "mix" ? 12 : pool.length;
      const count = size === "all" ? Math.min(ordered.length, cap) : Math.min(size, ordered.length);
      const round = ordered.slice(0, count);
      const columns = [0, 1, 2].map((col) =>
        shuffle(
          round.map((item) => ({
            cardId: `${item.id}-${col}`,
            itemId: item.id,
            text: col === 0 ? item.col1 : col === 1 ? item.col2 : item.col3,
          })),
        ),
      ) as [BoardCard[], BoardCard[], BoardCard[]];
      setQuiz(null);
      setMatch({
        columns,
        items: round,
        picked: {},
        gone: [],
        shaking: false,
        solved: 0,
        wrong: 0,
        hint: "",
        finished: false,
      });
      return;
    }
    const count = size === "all" ? ordered.length : Math.min(size, ordered.length);
    const queue = ordered.slice(0, count);
    setMatch(null);
    setQuiz({
      queue,
      pool,
      index: 0,
      options: optionsFor(queue[0], pool, nextMode),
      choice: null,
      status: "idle",
      correct: 0,
      wrong: 0,
      done: false,
    });
  }

  function answer(choice: string) {
    if (!quiz || quiz.status !== "idle" || quiz.done) return;
    const item = quiz.queue[quiz.index];
    const ok = choice === answerKey(item, mode);
    onGrade([item.id], ok, review);
    const session = noteSessionAnswer(ok);
    setCheer(
      mitunya
        ? { line: ok ? nextPraise() : nextMiss(), cast: castFor(item, session.run, timerOn), gag: nextGag(ok) }
        : null,
    );
    setQuiz({
      ...quiz,
      choice,
      status: ok ? "ok" : "no",
      correct: quiz.correct + (ok ? 1 : 0),
      wrong: quiz.wrong + (ok ? 0 : 1),
    });
  }

  function nextQuestion() {
    if (!quiz) return;
    const index = quiz.index + 1;
    if (index >= quiz.queue.length) {
      setQuiz({ ...quiz, done: true });
      return;
    }
    setQuiz({
      ...quiz,
      index,
      options: optionsFor(quiz.queue[index], quiz.pool, mode),
      choice: null,
      status: "idle",
    });
  }

  function pickCard(column: 1 | 2 | 3, card: BoardCard) {
    if (!match || match.shaking || match.gone.includes(card.cardId)) return;
    const picked = { ...match.picked, [column]: card.cardId };
    const ids = [picked[1], picked[2], picked[3]];
    if (ids.some((id) => !id)) {
      setMatch({ ...match, picked });
      return;
    }
    const chosen = ids.map((id, index) => match.columns[index].find((entry) => entry.cardId === id)!);
    const ok = match.items.some(
      (item) => item.col1 === chosen[0].text && item.col2 === chosen[1].text && item.col3 === chosen[2].text,
    );
    if (!ok) {
      onGrade(chosen.map((entry) => entry.itemId), false, review);
      noteSessionAnswer(false);
      setCheer(mitunya ? { line: nextMiss(), cast: castFor(null, 0, timerOn), gag: nextGag(false) } : null);
      setMatch({ ...match, picked, shaking: true, wrong: match.wrong + 1 });
      return;
    }
    const gone = [...match.gone, ...chosen.map((entry) => entry.cardId)];
    const solved = match.solved + 1;
    const matched = match.items.find(
      (item) => item.col1 === chosen[0].text && item.col2 === chosen[1].text && item.col3 === chosen[2].text,
    );
    const finished = solved >= match.items.length;
    if (matched) onGrade([matched.id], true, review);
    if (finished) {
      const clean = match.wrong === 0;
      const session = clean ? noteSessionAnswer(true) : addCoffee();
      setCheer(
        mitunya
          ? { line: nextPraise(), cast: castFor(matched ?? null, session.run, timerOn), gag: nextGag(true) }
          : null,
      );
    }
    setMatch({
      ...match,
      picked: {},
      gone,
      shaking: false,
      solved,
      finished: solved >= match.items.length,
    });
  }

  function showHint() {
    if (!match) return;
    const selectedId = match.picked[1] ?? match.picked[2] ?? match.picked[3];
    if (!selectedId) {
      setMatch({ ...match, hint: "Обери одну картку — підкажу речення або фразу." });
      return;
    }
    const column = match.columns.findIndex((cards) => cards.some((card) => card.cardId === selectedId));
    const card = match.columns[column].find((entry) => entry.cardId === selectedId);
    const item = match.items.find((entry) => entry.id === card?.itemId);
    if (!item) return;
    const text = item.example ? `${item.example}${item.exampleUk ? ` — ${item.exampleUk}` : ""}` : item.phrase;
    setMatch({ ...match, hint: text });
  }

  const current = quiz && !quiz.done ? quiz.queue[quiz.index] : null;
  const clock = `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;
  const modes: { id: Mode; label: string }[] = [
    { id: "prep", label: "Прийменник" },
    { id: "meaning", label: "Що це означає" },
    { id: "reverse", label: "Як сказати" },
    { id: "cloze", label: "Доповни" },
    { id: "match", label: "Три колонки" },
  ];

  return (
    <div>
      <div className="grid gap-3">
        <div className="flex gap-2 overflow-x-auto pb-1">
          {modes.map((item) => (
            <button
              key={item.id}
              type="button"
              className={mode === item.id ? "study-chip is-on" : "study-chip"}
              onClick={() => {
                setMode(item.id);
                setQuiz(null);
                setMatch(null);
              }}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="grid gap-2 sm:grid-cols-2">
          <label className="text-sm">
            Набір
            <select
              className="study-input mt-1"
              value={dataset}
              onChange={(event) => {
                setDataset(event.target.value);
                setQuiz(null);
                setMatch(null);
              }}
            >
              <option value="verbs">Дієслова з прийменниками</option>
              <option value="nvv">Іменникові сполучення</option>
              <option value="mistakes">Повторити помилки ({mistakeItems.length})</option>
              {lists.map((list) => (
                <option key={list.id} value={list.id}>
                  {list.name}
                </option>
              ))}
            </select>
          </label>
          <label className="text-sm">
            Блок
            <select
              className="study-input mt-1"
              value={String(block)}
              onChange={(event) => setBlock(event.target.value === "mix" ? "mix" : Number(event.target.value))}
            >
              <option value="mix">Навмання з усього</option>
              {Array.from({ length: blockCount }, (_, index) => (
                <option key={index} value={index}>
                  {index * 20 + 1}–{Math.min((index + 1) * 20, activeSource.length)}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {SIZES.map((item) => (
            <button
              key={String(item)}
              type="button"
              className={size === item ? "study-chip is-on" : "study-chip"}
              onClick={() => setSize(item)}
            >
              {item === "all" ? "Усі" : item}
            </button>
          ))}
          <label className="ml-auto inline-flex items-center gap-2 text-sm">
            <input type="checkbox" checked={hideKnown} onChange={(event) => setHideKnown(event.target.checked)} />
            Без вивчених
          </label>
          <label className="inline-flex items-center gap-2 text-sm">
            <input type="checkbox" checked={timerOn} onChange={(event) => setTimerOn(event.target.checked)} />
            Таймер
          </label>
          {mistakeItems.length > 0 ? (
            confirmClear ? (
              <span className="flex flex-wrap items-center gap-2 text-sm">
                Прибрати всі {mistakeItems.length} з черги?
                <button
                  type="button"
                  className="study-ghost"
                  onClick={() => {
                    onClearMistakes();
                    setConfirmClear(false);
                    if (review) {
                      setQuiz(null);
                      setMatch(null);
                    }
                  }}
                >
                  Так, очистити
                </button>
                <button type="button" className="study-ghost" onClick={() => setConfirmClear(false)}>
                  Ні
                </button>
              </span>
            ) : (
              <button type="button" className="study-ghost" onClick={() => setConfirmClear(true)}>
                Очистити помилки
              </button>
            )
          ) : null}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button type="button" className="study-primary" onClick={() => deal()}>
            {quiz || match ? "Новий раунд" : "Почати"}
          </button>
          {timerOn && (quiz || match) ? <p className="de text-lg tabular-nums">{clock}</p> : null}
          {mode === "match" && size === "all" ? (
            <p className="study-muted text-sm">На столі не більше 12 карток, щоб ними було зручно грати. Блок можна пройти цілком.</p>
          ) : null}
        </div>
      </div>

      {!quiz && !match ? (
        <p className="study-muted mt-6 text-sm leading-relaxed">
          Обери режим і натисни «Почати». Помилка не страшна: пара сама ляже в «Повторити помилки».
        </p>
      ) : null}

      {review && mistakeItems.length === 0 ? (
        <p className="study-card mt-4 text-sm">Помилок поки нема — можна спокійно йти далі.</p>
      ) : activeSource.length === 0 ? (
        <p className="study-card mt-4 text-sm">У цьому наборі поки порожньо.</p>
      ) : null}

      {quiz && current ? (
        <section className="study-card mt-4" aria-live="polite">
          <p className="study-muted text-sm">
            {quiz.index + 1} із {quiz.queue.length}
            <span className="mx-2">·</span>
            вірно {quiz.correct}
            <span className="mx-2">·</span>
            похибок {quiz.wrong}
          </p>
          <div className="study-bar mt-3" aria-hidden>
            <span style={{ width: `${(quiz.index / quiz.queue.length) * 100}%` }} />
          </div>
          <p className="mt-4 text-sm font-semibold text-[var(--study-pine)]">{promptOf(current, mode).kicker}</p>
          <h2 className="de mt-2 text-3xl leading-tight">{promptOf(current, mode).title}</h2>
          {promptOf(current, mode).note ? <p className="mt-2 text-lg">{promptOf(current, mode).note}</p> : null}
          <div className="mt-4 grid gap-2">
            {quiz.options.map((option) => {
              const picked = quiz.choice === option;
              const correct = option === answerKey(current, mode);
              const tone =
                quiz.status === "idle"
                  ? "study-option"
                  : correct
                    ? "study-option is-yes"
                    : picked
                      ? "study-option is-no"
                      : "study-option";
              return (
                <button key={option} type="button" className={tone} onClick={() => answer(option)} disabled={quiz.status !== "idle"}>
                  {option}
                </button>
              );
            })}
          </div>
          {quiz.status !== "idle" ? (
            <div className="study-feedback mt-4 rounded-2xl bg-[var(--study-wash)] p-4">
              <p className="font-semibold">{quiz.status === "ok" ? "Так, саме так." : "Майже. Запам’ятай ось це."}</p>
              {mitunya && cheer?.line ? <p className="study-toast mt-2">{cheer.line}</p> : null}
              {mitunya ? <MitunyaGag gag={cheer?.gag ?? null} /> : null}
              {mitunya ? <CastNote cast={cheer?.cast ?? null} /> : null}
              <p className="de mt-2 text-lg">{current.kind === "verb" ? `${current.col1} ${current.col2}` : current.phrase}</p>
              <p className="mt-1">{current.col3}</p>
              {current.example && current.kind === "verb" ? (
                <>
                  <p className="de mt-2">{current.example}</p>
                  <p className="study-muted text-sm">{current.exampleUk}</p>
                </>
              ) : null}
              <button type="button" className="study-primary mt-4" onClick={nextQuestion}>
                {quiz.index + 1 >= quiz.queue.length ? "Підсумок" : "Далі"}
              </button>
            </div>
          ) : null}
        </section>
      ) : null}

      {quiz?.done ? (
        <section className="study-card mt-4">
          <h2 className="font-serif text-3xl">Раунд закрито</h2>
          <p className="mt-2 text-lg">
            Вірно {quiz.correct} із {quiz.queue.length}.
          </p>
          <p className="study-muted mt-2 text-sm">
            {quiz.wrong === 0 ? "Чистенько. Можна брати наступний блок." : "Похибки вже чекають у наборі «Повторити помилки»."}
          </p>
          <button type="button" className="study-primary mt-4" onClick={() => deal()}>
            Ще один раунд
          </button>
        </section>
      ) : null}

      {match ? (
        <section className="mt-4">
          <div className="mb-3 flex flex-wrap items-center gap-3 text-sm">
            <p>
              Зібрано {match.solved} із {match.items.length}
            </p>
            <p>Похибок: {match.wrong}</p>
            <div className="study-bar min-w-32 flex-1" aria-hidden>
              <span style={{ width: `${(match.solved / Math.max(match.items.length, 1)) * 100}%` }} />
            </div>
            <button type="button" className="study-ghost" onClick={showHint}>
              Підказка
            </button>
          </div>
          {match.hint ? <p className="study-card mb-3 text-sm">{match.hint}</p> : null}
          {match.finished ? (
            <div className="study-card study-feedback mb-3">
              <h2 className="font-serif text-3xl">Усі пари зійшлися</h2>
              <p className="study-muted mt-2 text-sm">Похибок у цьому раунді: {match.wrong}.</p>
              {mitunya && cheer?.line ? <p className="study-toast mt-2">{cheer.line}</p> : null}
              {mitunya ? <MitunyaGag gag={cheer?.gag ?? null} /> : null}
              {mitunya ? <CastNote cast={cheer?.cast ?? null} /> : null}
            </div>
          ) : null}
          {!match.finished && mitunya && cheer?.line && match.shaking ? (
            <p className="study-toast study-feedback mb-3">{cheer.line}<MitunyaGag gag={cheer.gag} /></p>
          ) : null}
          <div className={`grid gap-3 md:grid-cols-3 ${match.shaking ? "study-shake" : ""}`}>
            {match.columns.map((column, index) => (
              <div key={headers[index]}>
                <h3 className="mb-2 text-sm font-semibold">{headers[index]}</h3>
                <div className="grid gap-2">
                  {column.map((card) => {
                    const hidden = match.gone.includes(card.cardId);
                    const selected = match.picked[(index + 1) as 1 | 2 | 3] === card.cardId;
                    if (hidden) return <div key={card.cardId} className="study-slot is-gone" />;
                    return (
                      <button
                        key={card.cardId}
                        type="button"
                        className={selected ? "study-slot is-on" : "study-slot"}
                        onClick={() => pickCard((index + 1) as 1 | 2 | 3, card)}
                      >
                        {card.text}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
