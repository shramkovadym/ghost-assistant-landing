import { collocationItems } from "./collocations";
import { letterOf, prepsIn } from "./text";
import type { CustomList, StudyItem } from "./types";
import { verbItems } from "./verbs";

export { collocationItems, verbItems };

export function customItems(list: CustomList): StudyItem[] {
  return list.rows.map((row, index) => ({
    id: `custom-${list.id}-${index}`,
    kind: "custom" as const,
    letter: letterOf(row.c1),
    title: row.c1,
    col1: row.c1,
    col2: row.c2,
    col3: row.uk,
    phrase: `${row.c1} ${row.c2}`.trim(),
    preps: prepsIn(`${row.c2} ${row.c1}`),
  }));
}

export function allBuiltIn(): StudyItem[] {
  return [...verbItems, ...collocationItems];
}
