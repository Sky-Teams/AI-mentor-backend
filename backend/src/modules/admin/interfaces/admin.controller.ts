import { StatusCodes } from "http-status-codes";
import type { Request, Response } from "express";
import { successResponse } from "../../../shared/http/api-response";
import type { AdminService } from "../application/admin.service";
import { SubscriptionService } from "src/modules/subscription/application/subscription.service";
import { JournalService } from "src/modules/journal/application/journal.service.js";
import { journalSectionPresets } from "src/modules/journal/domain/journal-section-presets.js";
import { AppError } from "src/shared/errors/app-error.js";

export class AdminController {
  public constructor(
    private readonly adminService: AdminService,
    private readonly subscriptionService: SubscriptionService,
    private readonly journalService: JournalService,
  ) {}

  public async listGuidelines(
    _request: Request,
    response: Response,
  ): Promise<void> {
    const guidelinePacks = await this.adminService.listGuidelinePacks();
    response.status(StatusCodes.OK).json(successResponse(guidelinePacks));
  }

  public async upsertGuideline(
    request: Request,
    response: Response,
  ): Promise<void> {
    const guidelinePack = await this.adminService.upsertGuidelinePack(
      request.body,
    );
    response.status(StatusCodes.OK).json(successResponse(guidelinePack));
  }

  public async listPromptTemplates(
    _request: Request,
    response: Response,
  ): Promise<void> {
    const templates = await this.adminService.listPromptTemplates();
    response.status(StatusCodes.OK).json(successResponse(templates));
  }

  public async upsertPromptTemplate(
    request: Request,
    response: Response,
  ): Promise<void> {
    const body = request.body as Record<string, unknown>;
    const template =
      typeof body.name === "string"
        ? await this.adminService.upsertPromptTemplate(request.body)
        : await this.adminService.updatePromptTemplateCustomContent(
            body.id as string,
            body.customContent as string | null,
          );
    response.status(StatusCodes.OK).json(successResponse(template));
  }

  public async listPlans(_request: Request, response: Response): Promise<void> {
    const plans = await this.adminService.listPlans();
    response.status(StatusCodes.OK).json(successResponse(plans));
  }

  public async upsertPlan(request: Request, response: Response): Promise<void> {
    const plan = await this.adminService.upsertPlan(request.body);
    response.status(StatusCodes.OK).json(successResponse(plan));
  }

  public async listUsersUsage(
    _request: Request,
    response: Response,
  ): Promise<void> {
    const users = await this.adminService.listUsersUsage();
    response.status(StatusCodes.OK).json(successResponse(users));
  }

  public async getRequestedPlans(
    request: Request,
    response: Response,
  ): Promise<void> {
    const result = await this.subscriptionService.getRequestedPlans();
    response.status(StatusCodes.OK).json(successResponse(result));
  }

  public async approveRequestedPlan(
    request: Request,
    response: Response,
  ): Promise<void> {
    const { id } = request.params as { id: string };
    const { userId } = request.body;

    const result = await this.subscriptionService.approveRequestedPlan(
      userId,
      id,
    );

    response.status(StatusCodes.OK).json(successResponse(result));
  }

  public listJournalSectionPresets(_req: Request, res: Response): void {
    res.status(StatusCodes.OK).json(successResponse(journalSectionPresets));
  }

  public async createJournal(req: Request, res: Response) {
    const journal = await this.journalService.createJournal(req.body);
    res.status(StatusCodes.CREATED).json(successResponse(journal));
  }

  public async extractJournalFromSource(
    req: Request,
    res: Response,
  ): Promise<void> {
    const { journalName, publisher, url, issn } = req.body as {
      journalName?: string;
      publisher?: string;
      url?: string;
      issn?: string | null;
    };

    if (!journalName || !url) {
      throw new AppError(
        "journalName and url are required",
        400,
        "JOURNAL_SOURCE_REQUIRED",
      );
    }

    const userId = req.auth!.userId;

    const journal = await this.journalService.extractJournalFromSource({
      journalName: journalName.trim(),
      publisher: publisher?.trim() || undefined,
      url: url.trim(),
      issn: issn ?? null,
      userId,
    });

    res.status(StatusCodes.OK).json(successResponse(journal));
  }
  public async updateJournal(req: Request, res: Response) {
    const journal = await this.journalService.updateJournal(
      req.params.id!,
      req.body,
    );
    res.status(StatusCodes.OK).json(successResponse(journal));
  }

  public async updateJournalSectionsOrder(
    req: Request,
    res: Response,
  ): Promise<void> {
    const { id } = req.params as { id: string };
    const { sectionIds } = req.body as {
      sectionIds: Array<{ sectionId: string; subsectionIds?: string[] }>;
    };

    const journal = await this.journalService.updateJournalSectionsOrder(
      id,
      sectionIds,
    );

    res.status(StatusCodes.OK).json(successResponse(journal));
  }

  public async searchJournalByName(req: Request, res: Response) {
    const journalName =
      (req.query.journalName as string | undefined)?.trim() ||
      req.body.journalName;

    const journal = await this.journalService.findJournalByName(journalName);

    res.status(StatusCodes.OK).json(successResponse(journal));
  }
}
