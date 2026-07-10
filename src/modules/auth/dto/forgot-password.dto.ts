import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, Length } from 'class-validator';

export class ForgotPasswordDto {
  @ApiProperty({ example: 'mona@example.com' })
  @IsEmail()
  @Length(5, 255)
  email!: string;
}
