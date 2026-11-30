import { IsUUID } from 'class-validator';

export class CreateJobHistoryDto {
  @IsUUID()
  jobId: string;
}
