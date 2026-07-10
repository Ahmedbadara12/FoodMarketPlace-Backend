import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsEnum } from 'class-validator';
import { StoreStaffRole } from '../entities/store-staff.entity';

export class AddStoreStaffDto {
  @ApiProperty({ example: 'cashier@zamalekbakery.eg' })
  @IsEmail()
  email!: string;

  @ApiProperty({ enum: StoreStaffRole, example: StoreStaffRole.MANAGER })
  @IsEnum(StoreStaffRole)
  role!: StoreStaffRole;
}
