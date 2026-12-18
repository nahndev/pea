import { SPEED_TEST_SIZES_MB, type SpeedTestSizeMb } from '@tomato/constants';
import { IsIn } from 'class-validator';

export class CreateSpeedTestRunDto {
  @IsIn([...SPEED_TEST_SIZES_MB])
  sizeMb: SpeedTestSizeMb;
}
