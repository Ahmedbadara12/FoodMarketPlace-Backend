import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEmail, IsOptional, IsString, Length, Matches } from 'class-validator';

export class RegisterDto {
  @ApiProperty({ example: 'Mona Merchant' })
  @IsString()
  @Length(2, 120)
  name!: string;

  @ApiProperty({ example: 'mona@example.com' })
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

  @ApiPropertyOptional({ example: '+201000000000' })
  @IsOptional()
  @IsString()
  @Length(7, 32)
  phoneNumber?: string;
}
