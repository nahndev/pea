import { Injectable, NotFoundException } from "@nestjs/common";
import {
  ErrorCode,
  type IssueSubjectStatus,
  type PlatformType,
  type RuleType,
  type Severity,
} from "@tomato/constants";
import type { DimensionValue, IssueSubjectView, IssueView, Paginated, PlatformLinkView } from "@tomato/types";
import type { IssueSubjectLink } from "../../generated/client";
import { DimensionsService, toDimensionValues } from "../dimensions/dimensions.service";
import { DEFAULT_SUBJECT, toSubjectView } from "../subjects/subject";
import { SubjectsService } from "../subjects/subjects.service";
import { ListIssuesQueryDto } from "./dto/list-issues-query.dto";
import { UpdateIssueSubjectDto } from "./dto/update-issue-subject.dto";
import {
  type IssueSubjectKey,
  type IssueSubjectWithLinks,
  IssueSubjectsRepository,
} from "./issue-subjects.repository";
import { type IssueWithRelations, IssuesRepository } from "./issues.repository";
import type { IssueExportTarget, NewIssue } from "./issues.types";

const toKey = ({ ruleId, subjectUuid }: IssueSubjectKey) =>
  `${ruleId}:${subjectUuid}`;

@Injectable()
export class IssuesService {
  constructor(
    private readonly issuesRepository: IssuesRepository,
    private readonly issueSubjectsRepository: IssueSubjectsRepository,
    private readonly subjectsService: SubjectsService,
    private readonly dimensionsService: DimensionsService,
  ) {}

  async createMany(
    analysisResultId: string,
    items: NewIssue[],
  ): Promise<number> {
    if (!items.length) return 0;
    const issues = items.map(({ subject = DEFAULT_SUBJECT, ...issue }) => ({
      ...issue,
      subject,
    }));
    await this.subjectsService.createMany(issues.map(({ subject }) => subject));
    await this.issueSubjectsRepository.createMany(
      issues.map(({ ruleId, subject }) => ({
        ruleId,
        subjectUuid: subject.uuid,
      })),
    );
    const links = await this.dimensionsService.link(issues.map(({ dimensions }) => dimensions));
    return this.issuesRepository.createMany(
      analysisResultId,
      issues.map(({ subject, dimensions: _, ...issue }, index) => ({
        ...issue,
        subjectUuid: subject.uuid,
        dimensions: links[index],
      })),
    );
  }

  async findDimensionOptions(analysisResultId: string): Promise<DimensionValue[]> {
    return this.dimensionsService.toOptions(await this.issuesRepository.sumDimensions(analysisResultId));
  }

  countBySeverity(
    analysisResultId: string,
    severity: Severity,
  ): Promise<number> {
    return this.issuesRepository.countBySeverity(analysisResultId, severity);
  }

  async findPage(
    analysisResultId: string,
    { status, severity, ruleType, dimension, limit, offset, ordering }: ListIssuesQueryDto,
  ): Promise<Paginated<IssueView>> {
    const { items, total } = await this.issuesRepository.findPage(
      analysisResultId,
      { status, severity, ruleType, dimensionIds: dimension },
      limit,
      offset,
      ordering,
    );
    return { items: await this.toViews(items), total };
  }

  async findOne(id: string): Promise<IssueView> {
    const issue = await this.issuesRepository.findById(id);
    if (!issue) throw new NotFoundException({ code: ErrorCode.ISSUE_NOT_FOUND });
    const [view] = await this.toViews([issue]);
    return view;
  }

  async updateSubject(
    id: string,
    { status }: UpdateIssueSubjectDto,
  ): Promise<IssueSubjectView> {
    const issueSubject = await this.issueSubjectsRepository.findById(id);
    if (!issueSubject)
      throw new NotFoundException({ code: ErrorCode.ISSUE_SUBJECT_NOT_FOUND });
    return this.toIssueSubjectView(
      await this.issueSubjectsRepository.update(id, { status }),
    );
  }

  /** Issue subject and its `platformType` link of each issue; throws when one is missing */
  async findExportTargets(
    ids: string[],
    platformType: PlatformType,
  ): Promise<Map<string, IssueExportTarget>> {
    const issues = await this.issuesRepository.findWithLinks(ids, platformType);
    if (issues.length !== new Set(ids).size)
      throw new NotFoundException({ code: ErrorCode.ISSUE_NOT_FOUND });
    return new Map(
      issues.map(({ id, issueSubject }) => {
        const [link] = issueSubject.links;
        return [id, { issueSubjectId: issueSubject.id, link: link ? this.toLinkView(link) : null }];
      }),
    );
  }

  async saveLink(issueSubjectId: string, { platformType, key, url }: PlatformLinkView): Promise<void> {
    await this.issueSubjectsRepository.createLink({ issueSubjectId, platformType, key, url });
  }

  private async toViews(issues: IssueWithRelations[]): Promise<IssueView[]> {
    if (!issues.length) return [];
    const keys = issues.map(({ ruleId, subjectUuid }) => ({ ruleId, subjectUuid }));
    const counts = await this.issuesRepository.countByKeys(keys);
    const countByKey = new Map(counts.map(({ count, ...key }) => [toKey(key), count]));
    return issues.map((issue) => this.toView(issue, countByKey.get(toKey(issue)) ?? 0));
  }

  private toView(issue: IssueWithRelations, issueCount: number): IssueView {
    return {
      id: issue.id,
      severity: issue.severity as Severity,
      description: issue.description,
      subject: toSubjectView(issue.subject),
      dimensions: toDimensionValues(issue.dimensions),
      issueSubject: this.toIssueSubjectView(issue.issueSubject),
      issueCount,
      createdAt: issue.createdAt.toISOString(),
      rule: {
        id: issue.rule.id,
        type: issue.rule.type as RuleType,
        description: issue.rule.description,
      },
    };
  }

  private toIssueSubjectView({ id, status, links }: IssueSubjectWithLinks): IssueSubjectView {
    return { id, status: status as IssueSubjectStatus, links: links.map((link) => this.toLinkView(link)) };
  }

  private toLinkView({ platformType, key, url }: IssueSubjectLink): PlatformLinkView {
    return { platformType: platformType as PlatformType, key, url };
  }
}
