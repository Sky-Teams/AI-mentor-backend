import type { JournalSectionDefinition } from "./journal.repository.js";

export const journalSectionPresets = [
  {
    title: "FIGURES AND TABLES",
    isOptional: true,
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
    title: "CLINICAL IMAGES AND VIDEOS",
    isOptional: true,
    maxWords: 166,
    sectionPrompt:
      "Include relevant clinical images or videos with clear captions, annotations, and explanations to support the case findings.",
    checklists: [
      {
        title: null,
        items: [
          "Include relevant media",
          "Ensure proper annotation",
          "Add captions",
          "Highlight key points",
          "Add video link if available",
        ],
      },
    ],
  },
  {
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
