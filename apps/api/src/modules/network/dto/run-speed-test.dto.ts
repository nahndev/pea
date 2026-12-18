import { NetworkLocation, SPEED_TEST_SIZES_MB, type SpeedTestSizeMb } from '@tomato/constants';
import { IsIn } from 'class-validator';

export class RunSpeedTestDto {
  @IsIn(Object.values(NetworkLocation))
  location: NetworkLocation;

  @IsIn([...SPEED_TEST_SIZES_MB])
  sizeMb: SpeedTestSizeMb;
}
