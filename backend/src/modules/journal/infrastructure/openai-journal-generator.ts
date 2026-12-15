import { z } from "zod";
import { PrismaClient } from "@prisma/client";
import { zodResponseFormat } from "openai/helpers/zod";
import { StatusCodes } from "http-status-codes";
import { env } from "src/shared/config/env";
import { AppError } from "src/shared/errors/app-error";
import { CreateJournalInput } from "src/modules/journal/domain/journal.repository.js";
import { journalSectionPresets } from "../domain/journal-section-presets.js";
import { type AiTarget, getAiClient } from "src/shared/ai/ai-client.js";
import { RateLimitError } from "openai";

export const AiJournalGenerationSchema = z.object({
  name: z.string().min(1),
  publisher: z.string().min(1),
  description: z.string().min(1),
  guidelinePack: z.string().min(1),
  sections: z.array(
    z.object({
      title: z.string().min(1),
      sectionOrder: z.number().int().min(1),
      isOptional: z.boolean().default(false),
      maxWords: z.number().int().min(1),
      sectionPrompt: z.string().min(1),
      checklists: z.array(
        z.object({
          title: z.string().nullable().default(null),
          items: z.array(z.string().min(1)).min(1),
        }),
      ),
      subsections: z.array(
        z.object({
          title: z.string().min(1),
          sectionOrder: z.number().int().min(1),
          isOptional: z.boolean().default(false),
          maxWords: z.number().int().min(1),
          sectionPrompt: z.string().min(1),
          checklists: z.array(
            z.object({
              title: z.string().nullable().default(null),
              items: z.array(z.string().min(1)).min(1),
            }),
          ),
        }),
      ),
    }),
  ),
});

export interface JournalGenerationContext {
  journalName: string;
  userPrompt: string;
}

const isSchemaValidationError = (error: unknown): boolean => {
  const apiError = error as { code?: string; message?: string };
  return (
    apiError?.code === "json_validate_failed" ||
    apiError?.message?.includes(
      "Generated JSON does not match the expected schema",
    ) === true
  );
};

export const buildJournalGenerationContext = (
  journalName: string,
  extra?: { publisher?: string; url?: string; issn?: string | null },
): JournalGenerationContext => {
  const extraInfoLines = [
    extra?.publisher ? `- Publisher: ${extra.publisher}` : "",
    extra?.url ? `- URL: ${extra.url}` : "",
    extra?.issn ? `- ISSN: ${extra.issn}` : "",
  ].filter(Boolean);

  const extraInfoBlock = extraInfoLines.length
    ? `
Known metadata (use as truth, do not contradict it):
${extraInfoLines.join("\n")}
${extra?.url ? "- Do not fetch or inspect the URL. Just use it as a reference label." : ""}
`
    : "";

  return {
    journalName,
    userPrompt: `
You are generating a journal template for a medical case report workflow.

Task:
Create a JSON object matching the journal schema for the journal named "${journalName}".
${extraInfoBlock}
Rules:
- Sections can have subsections, but subsections must NOT contain their own subsections.
- Do not add a "subsections" field inside any subsection object.
- subsections must always be included, use empty array [] if none. description is required too.
- Every item in a section's "subsections" array must be one complete subsection object. Never put field names, labels, punctuation, or strings directly in that array.

guidelinePack field:
- This must be a full instructional text (not a short label or code name) written for an AI reviewer, explaining how to review a case report section for this journal.
- Write it in clear sections with headers, covering:
  1. General expectations (case reporting principles, accuracy, no fabrication, tone)
  2. Content quality (precision, clinical accuracy, no redundancy)
  3. Review behavior (highlight gaps, give actionable feedback)
  4. Section-specific expectations (tailor feedback to each section's role)
  5. Output expectations (constructive, publication-focused feedback)
- Length: multiple short paragraphs or bullet lists, not a single sentence.

Requirements:
- Return a complete journal payload with name, publisher, description, guidelinePack, and sections.
- The sections should reflect a publication-ready case report structure appropriate for the journal.
- Use concise but useful checklists and section prompts.
- Prefer evidence-based structure, but do not invent unsupported facts.
- Keep the output valid JSON only.

- The following sections are mandatory, in addition to any others you generate:
  - "Case Reports" — the detailed clinical case description (patient info, history, findings, treatment, outcome).
  - "Figures and Tables" — all figures, images, and tables supporting the case, with captions/labels.
  - "References" — all cited sources.
- For each mandatory section above:
  - Include exactly one, as a root section (never a subsection).
  - It must be non-optional.
  - It must include a sectionPrompt describing its purpose, as noted above.
  - Include it even if the journal guidelines don't mention it. "References" always goes last.

    `.trim(),
  };
};

export class OpenAiJournalGenerator {
  public constructor(private readonly prisma: PrismaClient) {}

  public async generateJournalTemplate(
    input: {
      journalName: string;
      publisher?: string;
      url?: string;
      issn?: string | null;
      userId: string;
    },
    ai: AiTarget,
  ): Promise<CreateJournalInput> {
    const context = buildJournalGenerationContext(input.journalName, {
      publisher: input.publisher,
      url: input.url,
      issn: input.issn,
    });

    let response;

    try {
      response = await getAiClient(ai.provider).beta.chat.completions.parse({
        model: ai.model,
        temperature: 0.3,
        messages: [
          {
            role: "system",
            content:
              "You generate structured journal templates for medical case report workflows. Return only a JSON object that conforms exactly to the supplied schema. In particular, each `subsections` array must contain only objects matching the subsection schema; use [] when there are no subsections.",
          },
          { role: "user", content: context.userPrompt },
        ],
        response_format: zodResponseFormat(
          AiJournalGenerationSchema,
          "journal_template_generation",
        ),
      });
    } catch (error: any) {
      const isLengthError =
        error?.name === "LengthFinishReasonError" ||
        error?.type === "LengthFinishReasonError" ||
        error?.message?.includes("length limit was reached");

      const isContextTooLong = error?.code === "context_length_exceeded";

      if (isLengthError || isContextTooLong) {
        throw new AppError(
          "The generated journal is too large for the AI response limit. Please try again.",
          StatusCodes.UNPROCESSABLE_ENTITY,
          "AI_RESPONSE_LIMIT_REACHED",
        );
      }

      if (isSchemaValidationError(error)) {
        throw new AppError(
          "The AI returned an invalid journal template. Please try again.",
          StatusCodes.BAD_GATEWAY,
          "AI_SCHEMA_VALIDATION_FAILED",
        );
      }

      if (error instanceof RateLimitError) {
        throw new AppError(
          "The AI service is busy. Please try again shortly.",
          StatusCodes.TOO_MANY_REQUESTS,
          "AI_RATE_LIMITED",
        );
      }

      throw error;
    }

    const parsed = response.choices[0]?.message.parsed;
    if (!parsed) {
      throw new AppError(
        "AI journal generation response could not be parsed.",
        StatusCodes.BAD_GATEWAY,
        "AI_PARSE_ERROR",
      );
    }

    await this.prisma.aiUsageLog.create({
      data: {
        userId: input.userId,
        provider: ai.provider,
        model: ai.model,
        operation: "JOURNAL_GENERATION",
        status: "SUCCESS",
        technicalInputTokens: response.usage?.prompt_tokens ?? 0,
        technicalOutputTokens: response.usage?.completion_tokens ?? 0,
        technicalTotalTokens: response.usage?.total_tokens ?? 0,
      },
    });

    return {
      ...parsed,
      name: input.journalName || parsed.name,
      publisher: input.publisher || parsed.publisher,
      specialtyId: "",
      sections: parsed.sections.map((section, index) => ({
        ...section,
        key: journalSectionPresets.find(
          (preset) => preset.key === section.title.trim().toUpperCase(),
        )?.key,
        sectionOrder: section.sectionOrder ?? index + 1,
        isOptional: section.isOptional ?? false,
        maxWords: section.maxWords,
        checklists: section.checklists,
        subsections: section.subsections.map((subsection) => ({
          ...subsection,
          isOptional: subsection.isOptional ?? false,
        })),
      })),
    };
  }
}
