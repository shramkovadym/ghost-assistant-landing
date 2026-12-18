import type { StudyItem } from "./types";

export const PRAISE = [
  "Молодець, Мітюня!",
  "Так тримати, Мітька!",
  "О, красиво, Мітюня, ще один у скарбничку!",
  "Без промахів, Мітюню!",
  "Зошит задоволений. І Мітька теж.",
];

export const SOFT_MISS = "Нічого, Мітюня, закинув у повторення — ще зловиш";

const AKK = new Set(["für", "um", "durch", "ohne", "gegen"]);
const DAT = new Set(["mit", "von", "zu", "bei", "aus"]);

export type CastId = "akk" | "dat" | "cat" | "boss";

export type CastLine = {
  id: CastId;
  name: string;
  line: string;
};

let lastPraise = -1;

export function nextPraise() {
  let index = Math.floor(Math.random() * PRAISE.length);
  if (index === lastPraise) index = (index + 1) % PRAISE.length;
  lastPraise = index;
  return PRAISE[index];
}

function prepsOf(item: StudyItem) {
  const fromField = (item.prep ?? "")
    .split("/")
    .map((part) => part.trim().toLocaleLowerCase("de"));
  const fromCol = (item.col2.match(/\b(für|um|durch|ohne|gegen|mit|von|zu|bei|aus|auf|über)\b/gi) ?? []).map((part) =>
    part.toLocaleLowerCase("de"),
  );
  return new Set([...fromField, ...fromCol]);
}

export function castFor(item: StudyItem | null, streak: number, timer: boolean): CastLine | null {
  if (item) {
    const verb = item.title.toLocaleLowerCase("de");
    const preps = prepsOf(item);
    if (verb === "sich freuen" && (preps.has("auf") || preps.has("über"))) {
      return {
        id: "cat",
        name: "Кіт-Коректор",
        line: "Різні прийменники — різні історії, не плутай.",
      };
    }
    if ([...preps].some((prep) => AKK.has(prep))) {
      return { id: "akk", name: "Пан Аккузатив", line: "Куди без об’єкта?" };
    }
    if ([...preps].some((prep) => DAT.has(prep))) {
      return { id: "dat", name: "Тітка Датив", line: "Спокійно, без драми." };
    }
  }
  if (streak >= 5) {
    return { id: "cat", name: "Кіт-Коректор", line: "П’ять поспіль. Я майже не червонію." };
  }
  if (timer) {
    return { id: "boss", name: "Шеф Дедлайнів", line: "Тік-так, але без паніки." };
  }
  return null;
}
