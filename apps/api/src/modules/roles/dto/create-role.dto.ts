import { IsArray, IsNotEmpty, IsOptional, IsString } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateRoleDto {
  @ApiProperty({ example: 'Customer Support Lead' })
  @IsString()
  @IsNotEmpty({ message: 'Role name is required' })
  name!: string;

  @ApiProperty({ example: 'SUPPORT_LEAD' })
  @IsString()
  @IsNotEmpty({ message: 'Role code is required' })
  code!: string;

  @ApiPropertyOptional({ example: 'Handles customer support and ticket management' })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiProperty({ example: ['members:read', 'leads:read'] })
  @IsArray()
  @IsString({ each: true })
  permissionCodes!: string[];
}
