import type { JournalSectionPreset } from "../types/api";
import {
  createChecklist,
  createItem,
  createSection,
  type SectionDraft,
} from "./journalForm";

// Lists the preset sections and marks the ones already in the draft.
export const getJournalSectionOptions = (
  sections: SectionDraft[],
  presets: JournalSectionPreset[],
) => {
  const sectionKeys = new Set(
    sections.flatMap((section) =>
      [section, ...(section.subsections ?? [])].map(({ title }) =>
        title.trim().toUpperCase(),
      ),
    ),
  );

  return presets.map((preset) => ({
    preset,
    isIncluded: sectionKeys.has(preset.title.trim().toUpperCase()),
  }));
};

// Adds selected preset sections to the draft without creating duplicates.
export const appendJournalSectionPresets = (
  sections: SectionDraft[],
  presets: JournalSectionPreset[],
): SectionDraft[] => {
  const newSections = getJournalSectionOptions(sections, presets)
    .filter(({ isIncluded }) => !isIncluded)
    .map(({ preset }) => ({
      ...createSection(),
      ...preset,
      maxWords: String(preset.maxWords),
      checklists: preset.checklists.map(({ title, items }) => ({
        ...createChecklist(),
        title: title ?? "",
        items: items.map((text) => ({ ...createItem(), text })),
      })),
    }));

  return [...sections, ...newSections];
};
