import type { CaseName, StudyItem } from "./types";

const PREP_RE =
  /\b(an|auf|aus|außer|bei|bis|durch|für|gegen|hinter|in|mit|nach|neben|ohne|über|um|unter|von|vor|zu|zwischen|als)\s+\+\s+(Akk|Dat|Gen|Nom)/gi;

export function fold(value: string): string {
  return value
    .toLocaleLowerCase("de")
    .replace(/ä/g, "ae")
    .replace(/ö/g, "oe")
    .replace(/ü/g, "ue")
    .replace(/ß/g, "ss");
}

export function coreVerb(verb: string): string {
  return verb.replace(/^(sich etwas |sich |es )/, "");
}

export function letterOf(value: string): string {
  const core = coreVerb(value).trim();
  const ch = core.charAt(0).toLocaleUpperCase("de");
  return ch || "#";
}

export function articleFor(gender: string): string {
  const g = gender.trim();
  if (g.startsWith("Pl")) return "die";
  if (g.startsWith("f")) return "die";
  if (g.startsWith("m. oder")) return "der/die";
  if (g.startsWith("f. oder")) return "die/das";
  if (g.startsWith("n. oder")) return "das/der";
  if (g.startsWith("m")) return "der";
  if (g.startsWith("n")) return "das";
  return "";
}

export function nounLabel(head: string, gender: string): string {
  const article = articleFor(gender);
  return article ? `${article} ${head}` : head;
}

export function slotPhrase(phrase: string, head: string): string {
  const escaped = head.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const re = new RegExp(escaped, "i");
  if (!re.test(phrase)) return phrase;
  return phrase.replace(re, "…");
}

export function prepsIn(phrase: string): string[] {
  const found = new Set<string>();
  for (const match of phrase.matchAll(PREP_RE)) {
    const prep = match[1].toLocaleLowerCase("de");
    const kase = match[2] as CaseName;
    found.add(`${prep} + ${kase}`);
  }
  return [...found];
}

export function matchesQuery(item: StudyItem, query: string): boolean {
  const q = fold(query.trim());
  if (!q) return true;
  const hay = fold(
    [
      item.title,
      item.col1,
      item.col2,
      item.col3,
      item.phrase,
      item.example ?? "",
      item.exampleUk ?? "",
      item.prep ?? "",
    ].join(" "),
  );
  return hay.includes(q);
}

export function shuffle<T>(list: T[]): T[] {
  const next = [...list];
  for (let i = next.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    const swap = next[i];
    next[i] = next[j];
    next[j] = swap;
  }
  return next;
}

export function caseTone(kase?: string): "akk" | "dat" | "nom" | "gen" | "plain" {
  if (kase === "Akk") return "akk";
  if (kase === "Dat") return "dat";
  if (kase === "Nom") return "nom";
  if (kase === "Gen") return "gen";
  return "plain";
}
