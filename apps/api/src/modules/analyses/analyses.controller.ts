import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
  UploadedFiles,
  UseInterceptors,
} from "@nestjs/common";
import { FileFieldsInterceptor } from "@nestjs/platform-express";
import {
  ApiBadRequestResponse,
  ApiBody,
  ApiConsumes,
  ApiCreatedResponse,
  ApiNoContentResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiTags,
} from "@nestjs/swagger";
import { AnalysisSchema, Permission } from "@tomato/constants";
import { diskStorage } from "multer";
import { RequirePermission } from "../../common/decorators/require-permission.decorator";
import { RemoveUploadsInterceptor } from "../../common/interceptors/remove-uploads.interceptor";
import { UPLOAD_TMP_DIR } from "../files/files.constants";
import { LogFileField, MAX_LOG_FILE_SIZE } from "./analyses.constants";
import { AnalysesService } from "./analyses.service";
import type { UploadedLogFiles } from "./analyses.types";
import { CreateAnalysisDto } from "./dto/create-analysis.dto";

@ApiTags("analyses")
@Controller("analyses")
export class AnalysesController {
  constructor(private readonly analysesService: AnalysesService) {}

  @Post()
  @RequirePermission(Permission.REPO_ANALYSIS)
  @ApiConsumes("multipart/form-data")
  @ApiBody({
    schema: {
      type: "object",
      required: ["repo", "schema", "title"],
      properties: {
        repo: { type: "string", minLength: 1, maxLength: 255 },
        schema: { type: "string", enum: Object.values(AnalysisSchema) },
        title: { type: "string", minLength: 1, maxLength: 255 },
        [LogFileField.API_METRIC]: { type: "string", format: "binary", description: "Required when schema is API or QUERY" },
        [LogFileField.BUG_LOG]: { type: "string", format: "binary", description: "Required when schema is BUG" },
        [LogFileField.FRONTEND_METRIC]: { type: "string", format: "binary", description: "Required when schema is FRONTEND" },
        [LogFileField.N_PLUS_ONE_LOG]: { type: "string", format: "binary", description: "Required when schema is N_PLUS_ONE" },
        addOn: { type: "string", description: "Id of an add-on (GET /add-ons) converting the uploaded log from its format" },
      },
    },
  })
  @ApiCreatedResponse()
  @ApiBadRequestResponse()
  @UseInterceptors(
    FileFieldsInterceptor(
      Object.values(LogFileField).map((name) => ({ name, maxCount: 1 })),
      { storage: diskStorage({ destination: UPLOAD_TMP_DIR }), limits: { fileSize: MAX_LOG_FILE_SIZE } },
    ),
    RemoveUploadsInterceptor,
  )
  create(
    @Body() dto: CreateAnalysisDto,
    @UploadedFiles() files?: UploadedLogFiles,
  ) {
    return this.analysesService.create(dto, files);
  }

  @Get(":id")
  @RequirePermission(Permission.REPO_VIEW)
  @ApiOkResponse()
  @ApiNotFoundResponse()
  findOne(@Param("id", ParseUUIDPipe) id: string) {
    return this.analysesService.findDetail(id);
  }

  @Delete(":id")
  @RequirePermission(Permission.REPO_DELETE)
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiNoContentResponse()
  @ApiNotFoundResponse()
  remove(@Param("id", ParseUUIDPipe) id: string) {
    return this.analysesService.remove(id);
  }
}
