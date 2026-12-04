import { Module } from '@nestjs/common';
import { IssuesModule } from '../issues/issues.module';
import { JiraExportService } from './jira-export.service';
import { JiraTemplatesService } from './jira-templates.service';
import { JiraClient } from './jira.client';
import { PlatformsController } from './platforms.controller';
import { PlatformsRepository } from './platforms.repository';
import { PlatformsService } from './platforms.service';

@Module({
  imports: [IssuesModule],
  controllers: [PlatformsController],
  providers: [PlatformsService, PlatformsRepository, JiraClient, JiraExportService, JiraTemplatesService],
})
export class PlatformsModule {}
