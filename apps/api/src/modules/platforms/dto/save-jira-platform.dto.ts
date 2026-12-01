import { JIRA_LABEL_PATTERN, MAX_JIRA_LABEL_LENGTH, MAX_JIRA_LABELS, PlatformFeature } from '@tomato/constants';
import { Transform } from 'class-transformer';
import { ArrayMaxSize, ArrayUnique, IsArray, IsBoolean, IsIn, IsNotEmpty, IsString, Matches, MaxLength } from 'class-validator';
import { CheckJiraConnectionDto } from './check-jira-connection.dto';

const trim = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);

export class SaveJiraPlatformDto extends CheckJiraConnectionDto {
  @IsBoolean()
  isActive: boolean;

  @IsArray()
  @ArrayUnique()
  @IsIn(Object.values(PlatformFeature), { each: true })
  features: PlatformFeature[];

  @Transform(trim)
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  projectKey: string;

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
}
