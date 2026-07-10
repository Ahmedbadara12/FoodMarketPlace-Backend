import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEmail, IsEnum, IsOptional, IsString, Length, Matches } from 'class-validator';
import { UserRole } from '../entities/user.entity';

export class CreateManagedUserDto {
  @ApiProperty({ example: 'Support Admin' })
  @IsString()
  @Length(2, 120)
  name!: string;

  @ApiProperty({ example: 'support@example.com' })
  @IsEmail()
  @Length(5, 255)
  email!: string;

  @ApiProperty({ example: 'StrongPass123!' })
  @IsString()
  @Length(8, 72)
  @Matches(/^(?=.*[A-Za-z])(?=.*\d).+$/, {
    message: 'password must contain at least one letter and one number',
  })
  password!: string;

  @ApiProperty({ enum: UserRole, example: UserRole.ADMIN })
  @IsEnum(UserRole)
  role!: UserRole;

  @ApiPropertyOptional({ example: '+201000000009' })
  @IsOptional()
  @IsString()
  @Length(7, 32)
  phoneNumber?: string;
}
