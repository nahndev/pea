import { MAX_PLATFORM_TOKEN_LENGTH, MAX_PLATFORM_URL_LENGTH } from '@tomato/constants';
import { Transform } from 'class-transformer';
import { IsEmail, IsNotEmpty, IsOptional, IsString, IsUrl, MaxLength } from 'class-validator';

const trim = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);

/** `https://<site>.atlassian.net` without trailing slashes */
const toBaseUrl = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim().replace(/\/+$/, '') : value);

export class CheckJiraConnectionDto {
  @Transform(toBaseUrl)
  @IsUrl({ protocols: ['https'], require_protocol: true })
  @MaxLength(MAX_PLATFORM_URL_LENGTH)
  url: string;

  @Transform(trim)
  @IsEmail()
  @MaxLength(255)
  email: string;

  /** Omitted: the saved token, only while the URL and email stay the same */
  @IsOptional()
  @Transform(trim)
  @IsString()
  @IsNotEmpty()
  @MaxLength(MAX_PLATFORM_TOKEN_LENGTH)
  apiToken?: string;
}
