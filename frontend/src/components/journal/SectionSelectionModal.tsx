import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { journalsApi } from "../../services/api/journal";
import type { JournalSectionPreset } from "../../types/api";
import type { SectionDraft } from "../../utils/journalForm";
import { getJournalSectionOptions } from "../../utils/journalSectionPresets";

type SectionSelectionModalProps = {
  sections: SectionDraft[];
  onCancel: () => void;
  onConfirm: (presets: JournalSectionPreset[]) => void;
};

// Lets the user choose which preset sections to add.
export const SectionSelectionModal = ({
  sections,
  onCancel,
  onConfirm,
}: SectionSelectionModalProps) => {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [selectedTitles, setSelectedTitles] = useState<string[]>([]);
  const [presets, setPresets] = useState<JournalSectionPreset[] | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const options = getJournalSectionOptions(sections, presets ?? []);
  const selectedPresets = options
    .filter(
      ({ preset, isIncluded }) =>
        !isIncluded && selectedTitles.includes(preset.title),
    )
    .map(({ preset }) => preset);

  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  useEffect(() => {
    let active = true;

    // Loads presets when the picker opens.
    const loadPresets = async () => {
      try {
        const data = await journalsApi.listSectionPresets();
        if (active) setPresets(data);
      } catch {
        if (active) setLoadFailed(true);
      }
    };

    void loadPresets();
    return () => {
      active = false;
    };
  }, []);

  return (
    <dialog
      ref={dialogRef}
      className="journal-section-selection-modal"
      aria-labelledby="journal-section-selection-title"
      aria-describedby="journal-section-selection-description"
      onCancel={(event) => {
        event.preventDefault();
        onCancel();
      }}
    >
      <h2 id="journal-section-selection-title">Add preset sections</h2>
      <p className="muted-text" id="journal-section-selection-description">
        Choose which sections to add to this journal.
      </p>
      {loadFailed ? (
        <p className="error-text" role="alert">
          Could not load presets. Close this window and try again.
        </p>
      ) : !presets ? (
        <p className="muted-text" role="status">
          Loading presets...
        </p>
      ) : null}
      {options.map(({ preset: { title }, isIncluded }) => (
        <label className="journal-check-field" key={title}>
          <input
            checked={isIncluded || selectedTitles.includes(title)}
            disabled={isIncluded}
            onChange={(event) => {
              const checked = event.currentTarget.checked;
              setSelectedTitles((current) =>
                checked
                  ? [...current, title]
                  : current.filter((selectedTitle) => selectedTitle !== title),
              );
            }}
            type="checkbox"
          />
          {title}
          {isIncluded && " (already included)"}
        </label>
      ))}
      <div className="button-row journal-ai-modal-actions">
        <button
          className="secondary-button"
          onClick={onCancel}
          type="button"
        >
          Cancel
        </button>
        <button
          className="primary-button"
          disabled={selectedPresets.length === 0}
          onClick={() => onConfirm(selectedPresets)}
          type="button"
        >
          Add selected sections
        </button>
      </div>
    </dialog>
  );
};
