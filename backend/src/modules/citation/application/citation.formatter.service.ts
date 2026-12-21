import { AppError } from "src/shared/errors/app-error";
import { StatusCodes } from "http-status-codes";
import { APACitationFormatter } from "../infrastructure/formatters/apa.formatter";
import { Citation } from "../domain/citation";
import { IEEECitationFormatter } from "../infrastructure/formatters/IEEE.formatter";
import { AMACitationFormatter } from "../infrastructure/formatters/ama.formatter";
import { ChicagoFullNoteCitationFormatter } from "../infrastructure/formatters/chicago.full.note.formatter";
import { ChicagoAuthorDateCitationFormatter } from "../infrastructure/formatters/chicago.author.date.formatter";
import { MLACitationFormatter } from "../infrastructure/formatters/mla.formatter";
import { HarvardCitationFormatter } from "../infrastructure/formatters/harvard.formatter";
import { OSCOLACitationFormatter } from "../infrastructure/formatters/OSCOLA.formatter";
import { ReferenceStyle } from "src/modules/references/domain/reference";
import { ProjectService } from "src/modules/projects/application/project.service";
import { SectionContent } from "src/modules/projects/domain/project";
import { ReferenceFormatterService } from "src/modules/references/application/reference.formatter.service";

export class CitationFormatterService {
  constructor(
    private readonly apa: APACitationFormatter,
    private readonly chicagoAuthorDate: ChicagoAuthorDateCitationFormatter,
    private readonly harvard: HarvardCitationFormatter,
    private readonly mla: MLACitationFormatter,
    private readonly ieeeCitationFormat: IEEECitationFormatter,
    private readonly amaCitationFormat: AMACitationFormatter,
    private chicagoFullNoteCitationFormat: ChicagoFullNoteCitationFormatter,
    private oscolaCitationFormat: OSCOLACitationFormatter,
    private readonly projectService: ProjectService,
    private readonly referenceFormatterService: ReferenceFormatterService,
  ) {}

  public async updateCitationStyle(
    projectId: string,
    ownerId: string,
    style: ReferenceStyle,
  ) {
    const project = await this.projectService.getProject(projectId, ownerId);

    if (!project || !project.sections?.length) {
      throw new AppError(
        "Project was not found.",
        StatusCodes.NOT_FOUND,
        "PROJECT_NOT_FOUND",
      );
    }

    const referenceSection = await this.projectService.getSection(
      projectId,
      ownerId,
      "REFERENCES",
    );

    if (!referenceSection) {
      throw new AppError(
        "References section was not found.",
        StatusCodes.NOT_FOUND,
        "REFERENCES_NOT_FOUND",
      );
    }

    const referenceItems =
      referenceSection.content.references?.items.filter(
        (item) => "reference" in item,
      ) ?? [];

    const referencesMap = new Map(
      referenceItems
        .filter((item) => "reference" in item)
        .map((item, index) => [
          item.reference.id.toString(),
          {
            reference: item.reference,
            referenceIndex: index + 1,
          },
        ]),
    );

    const updatedSections = [];

    for (const section of project.sections) {
      const sourceContent = section.content;
      let updatedItems = sourceContent.references?.items ?? [];

      if (section.key === "REFERENCES") {
        updatedItems = await Promise.all(
          referenceItems.map(async (ref) => {
            const formatted = await this.referenceFormatterService.format(
              ref.reference,
              "JOURNAL",
              style,
            );

            return {
              ...ref,
              formattedText: formatted ?? ref.formattedText,
              style,
            };
          }),
        );
      } else {
        const items = updatedItems.filter((item) => "referenceId" in item);

        if (items.length) {
          updatedItems = await Promise.all(
            updatedItems.map(async (item) => {
              if (!("referenceId" in item)) {
                return item;
              }

              const reference = referencesMap.get(item.referenceId.toString());

              if (!reference) {
                return item;
              }

              const formatted = await this.generateCitation({
                style,
                reference: reference.reference,
                referenceIndex: reference.referenceIndex,
              });

              return {
                ...item,
                formattedText: formatted.formattedText ?? item.formattedText,
                footnote: formatted.footnote ?? item.footnote,
              };
            }),
          );
        }
      }

      const updatedContent: SectionContent = {
        ...sourceContent,
        references: {
          ...sourceContent.references,
          style,
          items: updatedItems,
        },
      };

      await this.projectService.updateSection({
        projectId,
        ownerId,
        sectionKey: section.key,
        content: updatedContent,
      });

      updatedSections.push({
        ...section,
        content: updatedContent,
      });
    }

    return updatedSections;
  }

  public async generateCitation(
    input: Citation,
  ): Promise<{ formattedText?: string; footnote?: string }> {
    switch (input.style) {
      case "APA":
        return this.apa.formatCitation(input.reference);
      case "IEEE":
      case "VANCOUVER":
        return this.ieeeCitationFormat.formatCitation(
          input.reference,
          input.referenceIndex,
        );
      case "AMERICAN_CHEMICAL_SOCIETY":
      case "AMA":
        return this.amaCitationFormat.formatCitation(
          input.reference,
          input.referenceIndex,
        );
      case "CHICAGO_FULL_NOTE":
        return this.chicagoFullNoteCitationFormat.formatCitation(
          input.reference,
        );
      case "OSCOLA":
        return this.oscolaCitationFormat.formatCitation(input.reference);
      case "CHICAGO_AUTHOR_DATE":
        return this.chicagoAuthorDate.formatCitation(input.reference);
      case "MLA":
        return this.mla.formatCitation(input.reference);
      case "HARVARD":
        return this.harvard.formatCitation(input.reference);
      default:
        throw new AppError(
          "Unsupported citation type",
          StatusCodes.BAD_REQUEST,
          "UNSUPPORTED_CITATION_TYPE",
        );
    }
  }
}
