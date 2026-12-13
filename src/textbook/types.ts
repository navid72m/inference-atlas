export type Ref = { id: string; label: string };
export type Section = { title: string; text: string[]; equation?: string; code?: string; refs?: string[] };
export type Exercise = { question: string; options: string[]; answer: number; explanation: string };
export type ChapterBody = {
  motivation: Section;
  intuition: Section;
  technical: Section;
  derivation: Section;
  worked: Section;
  visualization: Section;
  implementation: Section;
  hardware: Section;
  tradeoffs: Section;
  misconceptions: Section;
  practical: Section;
  exercise: Exercise;
  summary: string[];
};
export type ChapterModule = { id: string; body: ChapterBody };
export type CatalogChapter = {
  id: string; title: string; volume: 1 | 2 | 3 | 4; module: number; moduleTitle: string;
  difficulty: "Foundations" | "Intermediate" | "Advanced";
  minutes: number; objectives: string[]; prerequisites: string[]; keywords: string[];
  references: string[]; visualization: string[]; status: "complete" | "partial" | "planned";
};
