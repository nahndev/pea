import { MAX_JIRA_EXPORT_ISSUES } from '@tomato/constants';
import { Type } from 'class-transformer';
import { ArrayMaxSize, ArrayMinSize, ArrayUnique, IsArray, IsNotEmpty, IsString, IsUUID, ValidateNested } from 'class-validator';

export class JiraIssueInputDto {
  @IsUUID()
  issueId: string;

  /** Cut to the Jira limit */
  @IsString()
  @IsNotEmpty()
  summary: string;

  /** Markdown of the issue export, cut to the Jira limit */
  @IsString()
  description: string;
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
