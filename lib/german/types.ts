export type CaseName = "Akk" | "Dat" | "Nom" | "Gen";

export type StudyKind = "verb" | "nvv" | "custom";

export type StudyItem = {
  id: string;
  kind: StudyKind;
  letter: string;
  title: string;
  col1: string;
  col2: string;
  col3: string;
  phrase: string;
  example?: string;
  exampleUk?: string;
  prep?: string;
  kase?: CaseName;
  preps: string[];
};

export type CustomList = {
  id: string;
  name: string;
  rows: { c1: string; c2: string; uk: string }[];
};

export type ProgressState = {
  mistakes: Record<string, number>;
  known: string[];
  lists: CustomList[];
  /** Correct answers in a row for an item, outside the review set. */
  runs?: Record<string, number>;
};
