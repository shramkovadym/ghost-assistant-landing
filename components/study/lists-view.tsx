"use client";

import { useState } from "react";
import { parseCustomList } from "@/lib/german/progress";
import type { CustomList } from "@/lib/german/types";

export function ListsView({
  lists,
  onSave,
  onDelete,
}: {
  lists: CustomList[];
  onSave: (list: CustomList) => void;
  onDelete: (id: string) => void;
}) {
  const [name, setName] = useState("");
  const [text, setText] = useState("");
  const [error, setError] = useState("");

  function addList() {
    const rows = parseCustomList(text);
    if (!rows.length) {
      setError("Потрібні три колонки в рядку: слово | друга колонка | переклад.");
      return;
    }
    const list: CustomList = {
      id: `list-${Date.now()}`,
      name: name.trim() || "Мій список",
      rows,
    };
    onSave(list);
    setName("");
    setText("");
    setError("");
  }

  return (
    <div className="grid gap-4">
      <section className="study-card">
        <h2 className="font-serif text-2xl">Свій список</h2>
        <p className="study-muted mt-2 text-sm leading-relaxed">
          Кожен рядок — одна картка. Розділювач: вертикальна риска, крапка з комою або табуляція.
        </p>
        <p className="de study-muted mt-2 text-sm">warten | auf + Akk | чекати на</p>
        <label className="mt-4 block text-sm">
          Назва
          <input
            value={name}
            onChange={(event) => setName(event.target.value)}
            className="study-input mt-1"
            placeholder="Наприклад, дієслова з уроку"
          />
        </label>
        <label className="mt-3 block text-sm">
          Рядки
          <textarea
            value={text}
            onChange={(event) => setText(event.target.value)}
            className="study-input mt-1 min-h-36 resize-y"
            placeholder={"denken | an + Akk | думати про\nin Frage | stellen | ставити під сумнів"}
          />
        </label>
        {error ? <p className="mt-2 text-sm text-[var(--study-clay)]">{error}</p> : null}
        <button type="button" className="study-primary mt-4" onClick={addList}>
          Зберегти список
        </button>
      </section>

      {lists.length === 0 ? (
        <p className="study-muted text-sm">Поки що тут лише вбудовані списки. Свої з’являться на цій полиці.</p>
      ) : (
        lists.map((list) => (
          <article key={list.id} className="study-card">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-lg">{list.name}</h3>
                <p className="study-muted text-sm">{list.rows.length} карток</p>
              </div>
              <button type="button" className="study-ghost" onClick={() => onDelete(list.id)}>
                Прибрати
              </button>
            </div>
            <ul className="mt-3 grid gap-2">
              {list.rows.slice(0, 6).map((row, index) => (
                <li key={`${list.id}-${index}`} className="text-sm">
                  <span className="de">{row.c1}</span>
                  <span className="study-muted"> · {row.c2} · </span>
                  {row.uk}
                </li>
              ))}
              {list.rows.length > 6 ? <li className="study-muted text-sm">і ще {list.rows.length - 6}</li> : null}
            </ul>
          </article>
        ))
      )}
    </div>
  );
}
