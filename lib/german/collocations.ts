import raw from "./collocations.json";
import { letterOf, nounLabel, prepsIn, slotPhrase } from "./text";
import type { StudyItem } from "./types";

type RawCollocation = {
  id: string;
  head: string;
  gender: string;
  phrase: string;
  uk: string;
};

export const collocationItems: StudyItem[] = (raw as RawCollocation[]).map((row) => {
  const label = nounLabel(row.head, row.gender);
  return {
    id: row.id,
    kind: "nvv" as const,
    letter: letterOf(row.head),
    title: label,
    col1: label,
    col2: slotPhrase(row.phrase, row.head),
    col3: row.uk,
    phrase: row.phrase,
    example: row.phrase,
    exampleUk: row.uk,
    preps: prepsIn(row.phrase),
  };
});
