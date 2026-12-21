import { ReferenceStyle, toSuperscript } from "./reference";

type CitationItem = {
  referenceId?: string;
  reference?: { id?: string };
  formattedText?: string;
};

type SegmentType = "text" | "citation" | "figure";

type Segment = {
  rawStart: number;
  rawEnd: number;
  shownStart: number;
  shownEnd: number;
  isCitation: boolean;
};

export type CitationProjection = {
  text: string;
  segments: Segment[];
};

export type MappingBias = "start" | "end";

const getReferenceId = (item: CitationItem) =>
  item.referenceId ?? item.reference?.id ?? "";

export const createCitationProjection = (
  rawText: string,
  items: CitationItem[],
  style: ReferenceStyle,
): CitationProjection => {
  const referenceMap = new Map(
    items.map((item) => [getReferenceId(item), item]),
  );

  const markerRegex = /\{\{cite:([^}]+)\}\}/g;

  const segments: Segment[] = [];
  let shownText = "";
  let rawCursor = 0;
  let citationNumber = 0;

  const append = (
    value: string,
    rawStart: number,
    rawEnd: number,
    isCitation = false,
  ) => {
    const shownStart = shownText.length;

    shownText += value;

    segments.push({
      rawStart,
      rawEnd,
      shownStart,
      shownEnd: shownText.length,
      isCitation,
    });
  };

  let match: RegExpExecArray | null;

  while ((match = markerRegex.exec(rawText)) !== null) {
    const rawStart = match.index;
    const rawEnd = rawStart + match[0].length;

    // Preserve normal text.
    if (rawStart > rawCursor) {
      append(rawText.slice(rawCursor, rawStart), rawCursor, rawStart);
    }

    const reference = referenceMap.get(match[1]);

    // Preserve unknown markers.
    if (!reference) {
      append(match[0], rawStart, rawEnd);
      rawCursor = rawEnd;
      continue;
    }

    citationNumber++;

    const isFootnoteStyle = style === "CHICAGO_FULL_NOTE" || style === "OSCOLA";

    const replacement = isFootnoteStyle
      ? toSuperscript(citationNumber)
      : reference.formattedText || "";

    append(replacement, rawStart, rawEnd, true);

    rawCursor = rawEnd;
  }

  // Append remaining text.
  if (rawCursor < rawText.length) {
    append(rawText.slice(rawCursor), rawCursor, rawText.length);
  }

  return {
    text: shownText,
    segments,
  };
};

// Convert displayed position to raw position.
export const shownToRaw = (
  position: number,
  projection: CitationProjection,
  bias: MappingBias,
): number => {
  const { segments } = projection;

  if (!segments.length) return 0;

  for (const segment of segments) {
    if (position >= segment.shownStart && position <= segment.shownEnd) {
      if (!segment.isCitation) {
        return (
          segment.rawStart +
          Math.min(
            position - segment.shownStart,
            segment.rawEnd - segment.rawStart,
          )
        );
      }

      if (position === segment.shownStart) {
        return segment.rawStart;
      }

      if (position === segment.shownEnd) {
        return segment.rawEnd;
      }

      return bias === "start" ? segment.rawStart : segment.rawEnd;
    }
  }

  return position <= 0 ? 0 : segments[segments.length - 1].rawEnd;
};

// Convert raw position to displayed position.
export const rawToShown = (
  position: number,
  projection: CitationProjection,
  bias: MappingBias,
): number => {
  const { segments } = projection;

  if (!segments.length) return 0;

  for (const segment of segments) {
    if (position >= segment.rawStart && position <= segment.rawEnd) {
      if (!segment.isCitation) {
        return (
          segment.shownStart +
          Math.min(
            position - segment.rawStart,
            segment.shownEnd - segment.shownStart,
          )
        );
      }

      if (position === segment.rawStart) {
        return segment.shownStart;
      }

      if (position === segment.rawEnd) {
        return segment.shownEnd;
      }

      return bias === "start" ? segment.shownStart : segment.shownEnd;
    }
  }

  return position <= 0 ? 0 : projection.text.length;
};
