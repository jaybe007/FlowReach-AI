import { IsNotEmpty, IsString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class UpdateMemberRoleDto {
  @ApiProperty({ example: 'role_uuid_here' })
  @IsString()
  @IsNotEmpty({ message: 'Role ID is required' })
  roleId!: string;
}
