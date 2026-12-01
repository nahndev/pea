import { Module } from '@nestjs/common';
import { DimensionsModule } from '../dimensions/dimensions.module';
import { SubjectsRepository } from './subjects.repository';
import { SubjectsService } from './subjects.service';

@Module({
  imports: [DimensionsModule],
  providers: [SubjectsService, SubjectsRepository],
  exports: [SubjectsService],
})
export class SubjectsModule {}
