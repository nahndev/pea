import { Controller, Get, HttpCode, HttpStatus, Param, ParseUUIDPipe, Post, Query } from '@nestjs/common';
import { ApiAcceptedResponse, ApiNotFoundResponse, ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { Permission } from '@tomato/constants';
import { RequirePermission } from '../../common/decorators/require-permission.decorator';
import { ListIssuesQueryDto } from '../issues/dto/list-issues-query.dto';
import { ListMetricResultsQueryDto } from '../metrics/dto/list-metric-results-query.dto';
import { AnalysisResultService } from './analysis-result.service';

@ApiTags('analyses')
@Controller('analyses/:analysisId')
@RequirePermission(Permission.REPO_VIEW)
export class AnalysisResultController {
  constructor(private readonly analysisResultService: AnalysisResultService) {}

  @Post('results')
  @RequirePermission(Permission.REPO_ANALYSIS)
  @HttpCode(HttpStatus.ACCEPTED)
  @ApiAcceptedResponse()
  @ApiNotFoundResponse()
  async rerun(@Param('analysisId', ParseUUIDPipe) analysisId: string) {
    const { id } = await this.analysisResultService.rerun(analysisId);
    return { id };
  }

  @Get('issues')
  @ApiOkResponse()
  @ApiNotFoundResponse()
  listIssues(@Param('analysisId', ParseUUIDPipe) analysisId: string, @Query() query: ListIssuesQueryDto) {
    return this.analysisResultService.listIssues(analysisId, query);
  }

  @Get('issues/dimensions')
  @ApiOkResponse()
  @ApiNotFoundResponse()
  listIssueDimensions(@Param('analysisId', ParseUUIDPipe) analysisId: string) {
    return this.analysisResultService.listIssueDimensions(analysisId);
  }

  @Get('metrics')
  @ApiOkResponse()
  @ApiNotFoundResponse()
  listMetrics(@Param('analysisId', ParseUUIDPipe) analysisId: string, @Query() query: ListMetricResultsQueryDto) {
    return this.analysisResultService.listMetrics(analysisId, query);
  }

  @Get('metrics/filters')
  @ApiOkResponse()
  @ApiNotFoundResponse()
  listMetricFilterOptions(@Param('analysisId', ParseUUIDPipe) analysisId: string) {
    return this.analysisResultService.listMetricFilterOptions(analysisId);
  }

  @Get('metrics/summaries')
  @ApiOkResponse()
  @ApiNotFoundResponse()
  listMetricSummaries(@Param('analysisId', ParseUUIDPipe) analysisId: string) {
    return this.analysisResultService.listMetricSummaries(analysisId);
  }
}
