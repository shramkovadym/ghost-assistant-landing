import type { StudyItem } from "./types";

export const PRAISE = [
  "Молодець, Мітюня!",
  "Так тримати, Мітька!",
  "О, красиво, Мітюня, ще один у скарбничку!",
  "Без промахів, Мітюню!",
  "Зошит задоволений. І Мітька теж.",
  "Оце так Мітюня! Прийменник аж підстрибнув.",
  "Мітька, ти сьогодні в формі, як der Kaffee.",
  "Так! Зошит мало не розлив какао від радості.",
  "Мітюню, це було чисто, як свіжа сторінка.",
  "Браво. Кіт-коректор навіть не дістав червону ручку.",
  "Мітюня влучила, ніби знала цей рядок з пелюшок.",
  "Ой, який акуратний відмінок. Чашка сама знайшла блюдце.",
  "Ще трохи, і зошит поставить тобі п’ятірку чорнилом.",
  "Мітько, це не відповідь, це маленьке свято.",
  "Так тримати. Навіть шеф дедлайнів відклав годинник.",
];

export const MISSES = [
  "Нічого, Мітюня, закинув у повторення — ще зловиш.",
  "Ой, Мітько, прийменник вислизнув, як окріп з чашки.",
  "Не страшно. Зошит уже підклав цю картку зверху.",
  "Мітюню, це був майже шедевр. Майже.",
  "Ну таке. Кіт перевернувся і зробив вигляд, що не бачив.",
  "Записав у повторення. Там тепло і ніхто не кричить.",
  "Мітька, відмінок сьогодні капризує. Завтра послухається.",
  "Ой-ой, але зошит на твоєму боці. Чесно.",
  "Промахнулась, як ложка повз какао. Ще буде ковток.",
  "Нічого. Навіть пан Аккузатив інколи забуває, куди йти.",
  "Мітюня, помилка вже в черзі і поводиться чемно.",
  "Хех. Зошит ставить галочку «ще раз, але ніжно».",
];

export const HIT_GAGS = ["stamp", "coffee", "cat", "scraps", "crown"] as const;
export const MISS_GAGS = ["almost", "spill", "faceplant", "crumple", "peel"] as const;
export type Gag = (typeof HIT_GAGS)[number] | (typeof MISS_GAGS)[number];

const AKK = new Set(["für", "um", "durch", "ohne", "gegen"]);
const DAT = new Set(["mit", "von", "zu", "bei", "aus"]);

export type CastId = "akk" | "dat" | "cat" | "boss";

export type CastLine = {
  id: CastId;
  name: string;
  line: string;
};

let lastPraise = -1;
let lastMiss = -1;
let lastGag = "";

function pickNext<T>(list: readonly T[], last: number): { value: T; index: number } {
  let index = Math.floor(Math.random() * list.length);
  if (index === last) index = (index + 1) % list.length;
  return { value: list[index], index };
}

export function nextPraise() {
  const picked = pickNext(PRAISE, lastPraise);
  lastPraise = picked.index;
  return picked.value;
}

export function nextMiss() {
  const picked = pickNext(MISSES, lastMiss);
  lastMiss = picked.index;
  return picked.value;
}

export function nextGag(correct: boolean): Gag {
  const list = correct ? HIT_GAGS : MISS_GAGS;
  let index = Math.floor(Math.random() * list.length);
  if (list[index] === lastGag) index = (index + 1) % list.length;
  lastGag = list[index];
  return list[index];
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
      return { id: "dat", name: "Тітка Датив", line: "Датив — це кому і з ким. Чашка тітці, не в повітря." };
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
