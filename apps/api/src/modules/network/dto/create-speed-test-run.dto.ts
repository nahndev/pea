import { NetworkLocation, SPEED_TEST_SIZES_MB, type SpeedTestSizeMb } from '@tomato/constants';
import { ArrayNotEmpty, ArrayUnique, IsArray, IsIn, IsOptional } from 'class-validator';

export class CreateSpeedTestRunDto {
  @IsIn([...SPEED_TEST_SIZES_MB])
  sizeMb: SpeedTestSizeMb;

  /** All when left out */
  @IsOptional()
  @IsArray()
  @ArrayNotEmpty()
  @ArrayUnique()
  @IsIn(Object.values(NetworkLocation), { each: true })
  locations?: NetworkLocation[];
}
