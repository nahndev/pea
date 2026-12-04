import { PlatformFeature } from '@tomato/constants';
import { Transform } from 'class-transformer';
import { ArrayUnique, IsArray, IsBoolean, IsIn, IsNotEmpty, IsString, MaxLength } from 'class-validator';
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
}
