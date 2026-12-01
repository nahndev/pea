import { Module } from '@nestjs/common';
import { IdentitiesModule } from '../identities/identities.module';
import { SubjectsRepository } from './subjects.repository';
import { SubjectsService } from './subjects.service';

@Module({
  imports: [IdentitiesModule],
  providers: [SubjectsService, SubjectsRepository],
  exports: [SubjectsService],
})
export class SubjectsModule {}
