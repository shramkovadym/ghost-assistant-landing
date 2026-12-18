import raw from "./verbs.json";
import { coreVerb, letterOf, prepsIn } from "./text";
import type { StudyItem } from "./types";

type RawVerb = {
  id: string;
  verb: string;
  prep: string;
  kase: "Akk" | "Dat" | "Nom";
  uk: string;
  example: string;
  exampleUk: string;
};

export const verbItems: StudyItem[] = (raw as RawVerb[])
  .map((row) => {
    const col2 = `${row.prep} + ${row.kase}`;
    return {
      id: row.id,
      kind: "verb" as const,
      letter: letterOf(row.verb),
      title: row.verb,
      col1: row.verb,
      col2,
      col3: row.uk,
      phrase: `${row.verb} ${col2}`,
      example: row.example,
      exampleUk: row.exampleUk,
      prep: row.prep,
      kase: row.kase,
      preps: prepsIn(col2),
    };
  })
  .sort(
    (a, b) =>
      coreVerb(a.title).localeCompare(coreVerb(b.title), "de") ||
      a.col2.localeCompare(b.col2, "de"),
  );
