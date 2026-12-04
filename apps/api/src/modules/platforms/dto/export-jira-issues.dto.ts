import { JiraDescriptionFormat, MAX_JIRA_EXPORT_ISSUES, MAX_PLATFORM_URL_LENGTH } from '@tomato/constants';
import { Type } from 'class-transformer';
import { ArrayMaxSize, ArrayMinSize, ArrayUnique, IsArray, IsIn, IsNotEmpty, IsOptional, IsString, IsUrl, IsUUID, MaxLength, ValidateNested } from 'class-validator';

export class JiraIssueInputDto {
  @IsUUID()
  issueId: string;

  /** Cut to the Jira limit */
  @IsString()
  @IsNotEmpty()
  summary: string;

  /** Markdown of the issue export, or Jira markup with `WIKI`; cut to the Jira limit */
  @IsString()
  description: string;

  @IsOptional()
  @IsIn(Object.values(JiraDescriptionFormat))
  descriptionFormat?: JiraDescriptionFormat;

  /** The issue page, linked from the Jira issue */
  @IsUrl({ require_tld: false, protocols: ['http', 'https'], require_protocol: true })
  @MaxLength(MAX_PLATFORM_URL_LENGTH)
  url: string;
}

export class ExportJiraIssuesDto {
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(MAX_JIRA_EXPORT_ISSUES)
  @ArrayUnique((issue: JiraIssueInputDto) => issue.issueId)
  @ValidateNested({ each: true })
  @Type(() => JiraIssueInputDto)
  issues: JiraIssueInputDto[];
}
