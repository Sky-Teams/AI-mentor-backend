import type { JournalSectionPreset } from "../types/api";
import { mapJournalSectionToDraft, type SectionDraft } from "./journalForm";

const sectionTitleKey = ({ key, title }: Pick<SectionDraft, "key" | "title">) => {
  const identifier = key ?? title.trim().toUpperCase();
  return identifier === "CASE REPORT" ? "CASE REPORTS" : identifier;
};

export const getJournalSectionPurpose = (section: SectionDraft) => {
  switch (sectionTitleKey(section)) {
    case "CASE REPORTS":
      return "Reference images in text";
    case "FIGURES AND TABLES":
      return "Upload images";
    default:
      return undefined;
  }
};

// Adds sections whose titles are still available, including subsection titles.
const appendMissingSections = (
  sections: SectionDraft[],
  additions: SectionDraft[],
): SectionDraft[] => {
  const sectionKeys = new Set(
    sections.flatMap((section) =>
      [section, ...section.subsections].map(sectionTitleKey),
    ),
  );

  const merged = [...sections];
  for (const section of additions) {
    const keys = [section, ...section.subsections].map(sectionTitleKey);
    if (keys.some((key) => sectionKeys.has(key))) continue;

    keys.forEach((key) => sectionKeys.add(key));
    merged.push(section);
  }
  return merged;
};

// Fills the draft with the default presets.
export const appendJournalSectionPresets = (
  sections: SectionDraft[],
  presets: JournalSectionPreset[],
): SectionDraft[] =>
  appendMissingSections(sections, presets.map(mapJournalSectionToDraft));

// Keeps presets still in the draft when the import has no matching title.
export const keepJournalSectionPresets = (
  importedSections: SectionDraft[],
  draftSections: SectionDraft[],
  presets: JournalSectionPreset[],
): SectionDraft[] => {
  const presetKeys = new Set(presets.map(sectionTitleKey));
  const retainedPresets = draftSections.filter((section) =>
    presetKeys.has(sectionTitleKey(section)),
  );
  return appendMissingSections(importedSections, retainedPresets);
};
