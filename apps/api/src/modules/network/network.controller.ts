import { Body, Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { ApiBadGatewayResponse, ApiBadRequestResponse, ApiGatewayTimeoutResponse, ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { Permission } from '@tomato/constants';
import { RequirePermission } from '../../common/decorators/require-permission.decorator';
import { RunSpeedTestDto } from './dto/run-speed-test.dto';
import { NetworkService } from './network.service';

@ApiTags('network')
@Controller('network')
@RequirePermission(Permission.MANAGER_NETWORK)
export class NetworkController {
  constructor(private readonly networkService: NetworkService) {}

  @Post('speed-tests')
  @HttpCode(HttpStatus.OK)
  @ApiOkResponse({ description: 'Download speed from the API server to the location' })
  @ApiBadRequestResponse()
  @ApiBadGatewayResponse()
  @ApiGatewayTimeoutResponse()
  runSpeedTest(@Body() dto: RunSpeedTestDto) {
    return this.networkService.runSpeedTest(dto);
  }
}
