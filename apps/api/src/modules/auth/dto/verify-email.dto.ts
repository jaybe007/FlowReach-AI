import { IsNotEmpty, IsString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class VerifyEmailDto {
  @ApiProperty({ example: 'tok_981248a912bc' })
  @IsString()
  @IsNotEmpty({ message: 'Verification token is required' })
  token!: string;
}
