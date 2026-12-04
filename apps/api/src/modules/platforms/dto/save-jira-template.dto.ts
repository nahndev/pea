import {
  JIRA_ISSUE_KEY_PATTERN,
  JIRA_LABEL_PATTERN,
  MAX_JIRA_LABEL_LENGTH,
  MAX_JIRA_LABELS,
  MAX_JIRA_TEMPLATE_DESCRIPTION_LENGTH,
  MAX_JIRA_TEMPLATE_SUMMARY_LENGTH,
} from '@tomato/constants';
import { Transform } from 'class-transformer';
import { ArrayMaxSize, ArrayUnique, IsArray, IsNotEmpty, IsString, Matches, MaxLength, ValidateIf } from 'class-validator';

const trim = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);

export class SaveJiraTemplateDto {
  @Transform(trim)
  @IsString()
  @IsNotEmpty()
  @MaxLength(MAX_JIRA_TEMPLATE_SUMMARY_LENGTH)
  summary: string;

  /** Rich text editor JSON with placeholders */
  @IsString()
  @MaxLength(MAX_JIRA_TEMPLATE_DESCRIPTION_LENGTH)
  description: string;

  @Transform(trim)
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  issueType: string;

  @IsArray()
  @ArrayMaxSize(MAX_JIRA_LABELS)
  @ArrayUnique()
  @IsString({ each: true })
  @Matches(JIRA_LABEL_PATTERN, { each: true })
  @MaxLength(MAX_JIRA_LABEL_LENGTH, { each: true })
  labels: string[];

  /** The epic; empty: none */
  @Transform(trim)
  @IsString()
  @ValidateIf(({ parentKey }: SaveJiraTemplateDto) => parentKey !== '')
  @Matches(JIRA_ISSUE_KEY_PATTERN)
  parentKey: string;
}
