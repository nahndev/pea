import { Module } from '@nestjs/common';
import { EventEmitterModule } from '@nestjs/event-emitter';
import { ScheduleModule } from '@nestjs/schedule';
import { AppConfigModule } from '@tomato/config';
import { HealthController } from './health/health.controller';
import { AiModule } from './modules/ai/ai.module';
import { ReposModule } from './modules/repos/repos.module';
import { AnalysisResultModule } from './modules/analysis-result/analysis-result.module';
import { AddOnsModule } from './modules/add-ons/add-ons.module';
import { AnalysesModule } from './modules/analyses/analyses.module';
import { AuthModule } from './modules/auth/auth.module';
import { ConditionsModule } from './modules/conditions/conditions.module';
import { GroupsModule } from './modules/groups/groups.module';
import { IssuesModule } from './modules/issues/issues.module';
import { JobHistoriesModule } from './modules/job-histories/job-histories.module';
import { JobsModule } from './modules/jobs/jobs.module';
import { ResourcesModule } from './modules/resources/resources.module';
import { MetricsModule } from './modules/metrics/metrics.module';
import { NetworkModule } from './modules/network/network.module';
import { PlatformsModule } from './modules/platforms/platforms.module';
import { IdentitiesModule } from './modules/identities/identities.module';
import { TodosModule } from './modules/todos/todos.module';
import { RulesModule } from './modules/rules/rules.module';
import { UsersModule } from './modules/users/users.module';
import { PrismaModule } from './prisma/prisma.module';

@Module({
  imports: [
    AppConfigModule,
    EventEmitterModule.forRoot(),
    ScheduleModule.forRoot(),
    PrismaModule,
    AuthModule,
    GroupsModule,
    UsersModule,
    ReposModule,
    AnalysesModule,
    AddOnsModule,
    RulesModule,
    IssuesModule,
    MetricsModule,
    ConditionsModule,
    ResourcesModule,
    JobsModule,
    JobHistoriesModule,
    PlatformsModule,
    IdentitiesModule,
    AnalysisResultModule,
    AiModule,
    NetworkModule,
    TodosModule,
  ],
  controllers: [HealthController],
})
export class AppModule {}
