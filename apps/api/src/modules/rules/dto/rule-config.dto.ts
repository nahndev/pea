import { IsInt, IsNumber, IsOptional, Max, Min } from 'class-validator';

export class RuleConfigDto {
  @IsOptional()
  @IsInt()
  @Min(1)
  thresholdMs?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(100)
  maxPercent?: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  minRequests?: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  minCount?: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  minLoads?: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  maxRequests?: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  maxRepeats?: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  maxKb?: number;
}
