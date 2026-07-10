import { Body, Controller, Get, Param, Patch, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { PaginatedResult } from '../../common/pagination/paginated-result.interface';
import { ApiEnvelopeOk } from '../../common/swagger/api-envelope.decorator';
import { Permissions } from '../auth/decorators/permissions.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { PermissionsGuard } from '../auth/guards/permissions.guard';
import { Permission } from '../auth/permissions/permissions';
import { ListUsersQueryDto } from './dto/list-users-query.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { User } from './entities/user.entity';
import { UsersService } from './users.service';

@ApiTags('users')
@ApiBearerAuth()
@Controller('admin/users')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get()
  @Permissions(Permission.USERS_READ)
  @ApiOperation({ summary: 'Admin list users' })
  @ApiEnvelopeOk()
  listUsers(@Query() query: ListUsersQueryDto): Promise<PaginatedResult<User>> {
    return this.usersService.listUsers(query);
  }

  @Patch(':userId')
  @Permissions(Permission.USERS_MANAGE)
  @ApiOperation({ summary: 'Admin update user profile, role, or phone number' })
  @ApiEnvelopeOk()
  updateUser(@Param('userId') userId: string, @Body() dto: UpdateUserDto): Promise<User> {
    return this.usersService.updateUser(userId, dto);
  }
}
