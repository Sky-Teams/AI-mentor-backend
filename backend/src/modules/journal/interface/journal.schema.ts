import z from "zod";

export const journalIdParamsSchema = z.object({
  id: z.string().min(1),
});

export const createJournalSchema = z.object({
  name: z.string().min(1).max(180),
  publisher: z.string().min(1).max(180).optional(),
  description: z.string().min(1).max(1000).optional(),
  guidelinePack: z.string().min(1),
  specialtyId: z.string().min(1),
  sections: z
    .array(
      z.object({
        title: z.string().trim().min(1).max(180),
        sectionOrder: z.number().int().min(1),
        isOptional: z.boolean().optional(),
        maxWords: z.number().min(1),
        sectionPrompt: z.string().min(1).optional(),
        checklists: z.array(
          z.object({
            title: z.string().min(1).max(180).nullable(),
            items: z.array(z.string().min(1).max(500)).optional().default([]),
          }),
        ),
        subsections: z
          .array(
            z.object({
              title: z.string().trim().min(1).max(180),
              sectionOrder: z.number().int().min(1),
              isOptional: z.boolean().optional(),
              maxWords: z.number().min(1),
              sectionPrompt: z.string().min(1).max(1000).optional(),
              checklists: z
                .array(
                  z.object({
                    title: z.string().min(1).max(180).nullable(),
                    items: z
                      .array(z.string().min(1).max(500))
                      .optional()
                      .default([]),
                  }),
                )
                .optional()
                .default([]),
            }),
          )
          .optional(),
      }),
    )
    .min(1),
}).superRefine(({ sections }, context) => {
  // Reject duplicate sections and subsections.
  const titles = new Set<string>();

  const checkTitle = (title: string, path: (string | number)[]) => {
    const key = title.toUpperCase();
    if (titles.has(key)) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path,
        message: `Section title "${title}" is already used in this journal.`,
      });
    }
    titles.add(key);
  };

  sections.forEach((section, index) => {
    checkTitle(section.title, ["sections", index, "title"]);
    section.subsections?.forEach((subsection, subsectionIndex) => {
      checkTitle(subsection.title, [
        "sections",
        index,
        "subsections",
        subsectionIndex,
        "title",
      ]);
    });
  });
});

export const specialtyIdQuerySchema = z.object({
  specialtyId: z.string().cuid().optional(),
});

export const updateJournalSchema = z.object({
  name: z.string().min(1).max(180).optional(),
  publisher: z.string().min(1).max(180).optional(),
  description: z.string().min(1).max(1000).optional(),
  guidelinePack: z.string().min(1).optional(),
  specialtyId: z.string().min(1).optional(),
  sections: z
    .array(
      z.object({
        id: z.string().optional(),
        title: z.string().min(1).max(180).optional(),
        sectionOrder: z.number().int().min(1).optional(),
        isOptional: z.boolean().optional().optional(),
        maxWords: z.number().min(1).optional(),
        sectionPrompt: z.string().min(1).max(1000).optional(),
        checklists: z
          .array(
            z.object({
              id: z.string().optional(),
              title: z.string().min(1).max(180).nullable().optional(),
              items: z.array(z.string().min(1).max(500)).optional().default([]),
            }),
          )
          .optional(),
        subsections: z
          .array(
            z.object({
              id: z.string().optional(),
              title: z.string().min(1).max(180).optional(),
              sectionOrder: z.number().int().min(1).optional(),
              isOptional: z.boolean().optional(),
              maxWords: z.number().min(1).optional(),
              sectionPrompt: z.string().min(1).max(1000).optional(),
              checklists: z
                .array(
                  z.object({
                    id: z.string().optional(),
                    title: z.string().min(1).max(180).nullable().optional(),
                    items: z
                      .array(z.string().min(1).max(500))
                      .optional()
                      .default([]),
                  }),
                )
                .optional()
                .default([]),
            }),
          )
          .optional(),
      }),
    )
    .min(1)
    .optional(),
});

export const updateSectionsOrderSchema = z.object({
  sectionIds: z.array(
    z.object({
      sectionId: z.string().cuid(),
      subsectionIds: z.array(z.string().cuid()).optional().default([]),
    }),
  ),
});

export const journalNameSchema = z.object({
  journalName: z.string().min(1),
});

export const journalSourceSchema = z.object({
  journalName: z.string().min(1),
  publisher: z.string().optional(),
  url: z.string().url(),
  issn: z.string().nullable().optional(),
});
