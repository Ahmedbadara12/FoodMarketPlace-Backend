import { ApiProperty } from '@nestjs/swagger';
import { IsEnum } from 'class-validator';
import { StoreStaffRole } from '../entities/store-staff.entity';

export class UpdateStoreStaffRoleDto {
  @ApiProperty({ enum: StoreStaffRole, example: StoreStaffRole.CASHIER })
  @IsEnum(StoreStaffRole)
  role!: StoreStaffRole;
}
