import { Body, Controller, Get, HttpCode, HttpStatus, Post, Put } from '@nestjs/common';
import { ApiBadGatewayResponse, ApiBadRequestResponse, ApiOkResponse, ApiTags, ApiUnprocessableEntityResponse } from '@nestjs/swagger';
import { Permission } from '@tomato/constants';
import { RequirePermission } from '../../common/decorators/require-permission.decorator';
import { CheckJiraConnectionDto } from './dto/check-jira-connection.dto';
import { ExportJiraIssuesDto } from './dto/export-jira-issues.dto';
import { SaveJiraPlatformDto } from './dto/save-jira-platform.dto';
import { JiraExportService } from './jira-export.service';
import { PlatformsService } from './platforms.service';

@ApiTags('platforms')
@Controller('platforms')
@RequirePermission(Permission.MANAGER_PLATFORM)
export class PlatformsController {
  constructor(
    private readonly platformsService: PlatformsService,
    private readonly jiraExportService: JiraExportService,
  ) {}

  @Get()
  @RequirePermission(Permission.REPO_VIEW, Permission.MANAGER_PLATFORM)
  @ApiOkResponse()
  findAll() {
    return this.platformsService.findAll();
  }

  @Get('jira')
  @ApiOkResponse()
  findJira() {
    return this.platformsService.findJira();
  }

  @Put('jira')
  @ApiOkResponse()
  @ApiBadRequestResponse()
  @ApiUnprocessableEntityResponse()
  saveJira(@Body() dto: SaveJiraPlatformDto) {
    return this.platformsService.saveJira(dto);
  }

  @Post('jira/connections')
  @HttpCode(HttpStatus.OK)
  @ApiOkResponse()
  @ApiBadRequestResponse()
  @ApiUnprocessableEntityResponse()
  @ApiBadGatewayResponse()
  checkJira(@Body() dto: CheckJiraConnectionDto) {
    return this.platformsService.checkJira(dto);
  }

  @Post('jira/issues')
  @RequirePermission(Permission.REPO_ANALYSIS)
  @HttpCode(HttpStatus.OK)
  @ApiOkResponse()
  @ApiBadRequestResponse()
  @ApiUnprocessableEntityResponse()
  @ApiBadGatewayResponse()
  exportIssues(@Body() dto: ExportJiraIssuesDto) {
    return this.jiraExportService.exportIssues(dto);
  }
}
