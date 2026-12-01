import { Module } from '@nestjs/common';
import { DimensionsController } from './dimensions.controller';
import { DimensionsRepository } from './dimensions.repository';
import { DimensionsService } from './dimensions.service';

@Module({
  controllers: [DimensionsController],
  providers: [DimensionsService, DimensionsRepository],
  exports: [DimensionsService],
})
export class DimensionsModule {}
