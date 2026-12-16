import type { JournalSectionDefinition } from "./journal.repository.js";

export const journalSectionPresets = [
  {
    key: "FIGURES AND TABLES",
    title: "FIGURES AND TABLES",
    isOptional: false,
    maxWords: 166,
    sectionPrompt: "Include relevant figures and tables with clear captions.",
    checklists: [
      {
        title: null,
        items: ["Number figures and tables", "Include captions or legends"],
      },
    ],
  },
  {
    key: "CASE REPORTS",
    title: "CASE REPORTS",
    isOptional: false,
    maxWords: 166,
    sectionPrompt:
      "Describe the clinical case, including the patient history, findings, treatment, and outcome. Reference relevant figures to support the case description.",
    checklists: [
      {
        title: null,
        items: [
          "Summarize the patient history and clinical findings",
          "Describe the treatment and outcome",
          "Reference relevant figures in the text",
        ],
      },
    ],
  },
  {
    key: "REFERENCES",
    title: "REFERENCES",
    isOptional: false,
    maxWords: 166,
    sectionPrompt:
      "Provide a complete list of all references cited in the case report, formatted according to the appropriate citation style.",
    checklists: [
      {
        title: null,
        items: [
          "Include all cited studies",
          "Use a consistent citation style",
          "Avoid uncited references",
        ],
      },
    ],
  },
] satisfies Required<
  Omit<JournalSectionDefinition, "sectionOrder" | "subsections">
>[];
