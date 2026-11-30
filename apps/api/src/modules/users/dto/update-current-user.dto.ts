import { PartialType, PickType } from '@nestjs/swagger';
import { CreateUserDto } from './create-user.dto';

/** The group stays an admin decision */
export class UpdateCurrentUserDto extends PartialType(PickType(CreateUserDto, ['name', 'username'])) {}
