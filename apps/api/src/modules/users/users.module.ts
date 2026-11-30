import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { GroupsModule } from '../groups/groups.module';
import { CurrentUserController } from './current-user.controller';
import { UsersController } from './users.controller';
import { UsersRepository } from './users.repository';
import { UsersService } from './users.service';

@Module({
  imports: [AuthModule, GroupsModule],
  controllers: [UsersController, CurrentUserController],
  providers: [UsersService, UsersRepository],
})
export class UsersModule {}
