import { Body, Controller, Delete, Get, HttpCode, HttpStatus, Param, Post, Put } from '@nestjs/common';
import { ApiBadGatewayResponse, ApiBadRequestResponse, ApiNoContentResponse, ApiNotFoundResponse, ApiOkResponse, ApiTags, ApiUnprocessableEntityResponse } from '@nestjs/swagger';
import { Permission } from '@tomato/constants';
import { RequirePermission } from '../../common/decorators/require-permission.decorator';
import { CheckJiraConnectionDto } from './dto/check-jira-connection.dto';
import { ExportJiraIssuesDto } from './dto/export-jira-issues.dto';
import { JiraIssueParamsDto } from './dto/jira-issue-params.dto';
import { JiraTemplateParamsDto } from './dto/jira-template-params.dto';
import { SaveJiraPlatformDto } from './dto/save-jira-platform.dto';
import { SaveJiraTemplateDto } from './dto/save-jira-template.dto';
import { JiraExportService } from './jira-export.service';
import { JiraTemplatesService } from './jira-templates.service';
import { PlatformsService } from './platforms.service';

@ApiTags('platforms')
@Controller('platforms')
@RequirePermission(Permission.MANAGER_PLATFORM)
export class PlatformsController {
  constructor(
    private readonly platformsService: PlatformsService,
    private readonly jiraExportService: JiraExportService,
    private readonly jiraTemplatesService: JiraTemplatesService,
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

  /** Checks a key, e.g. the epic of a template */
  @Get('jira/issues/:key')
  @ApiOkResponse()
  @ApiBadRequestResponse()
  @ApiNotFoundResponse()
  @ApiUnprocessableEntityResponse()
  @ApiBadGatewayResponse()
  findJiraIssue(@Param() { key }: JiraIssueParamsDto) {
    return this.platformsService.findJiraIssue(key);
  }

  /** Read by `Export to Jira` too */
  @Get('jira/templates')
  @RequirePermission(Permission.REPO_ANALYSIS, Permission.MANAGER_PLATFORM)
  @ApiOkResponse()
  findJiraTemplates() {
    return this.jiraTemplatesService.findAll();
  }

  @Put('jira/templates/:schema')
  @ApiOkResponse()
  @ApiBadRequestResponse()
  saveJiraTemplate(@Param() { schema }: JiraTemplateParamsDto, @Body() dto: SaveJiraTemplateDto) {
    return this.jiraTemplatesService.save(schema, dto);
  }

  @Delete('jira/templates/:schema')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiNoContentResponse()
  @ApiBadRequestResponse()
  removeJiraTemplate(@Param() { schema }: JiraTemplateParamsDto) {
    return this.jiraTemplatesService.remove(schema);
  }
}
