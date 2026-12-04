import { AnalysisSchema } from '@tomato/constants';
import { IsIn } from 'class-validator';

export class JiraTemplateParamsDto {
  @IsIn(Object.values(AnalysisSchema))
  schema: AnalysisSchema;
}
