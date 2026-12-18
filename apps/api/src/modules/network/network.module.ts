import { Module } from '@nestjs/common';
import { NetworkController } from './network.controller';
import { NetworkRepository } from './network.repository';
import { NetworkService } from './network.service';
import { SpeedTestRunner } from './speed-test.runner';

@Module({
  controllers: [NetworkController],
  providers: [NetworkService, NetworkRepository, SpeedTestRunner],
})
export class NetworkModule {}
