import {
  IsString,
  IsOptional,
  IsBoolean,
  IsEnum,
  IsArray,
  IsObject,
  ValidateNested,
  IsNotEmpty,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  MobilePlatform,
  PushProvider,
  NotificationCategory,
  SyncEntityType,
  SyncAction,
} from '@flowreach/shared';

export class RegisterMobileDeviceDto {
  @ApiProperty({ description: 'Unique hardware-bound client device ID' })
  @IsString()
  @IsNotEmpty()
  deviceId!: string;

  @ApiProperty({ enum: ['ios', 'android', 'web'], description: 'Client platform' })
  @IsString()
  @IsNotEmpty()
  platform!: MobilePlatform;

  @ApiPropertyOptional({ description: 'Device model name (e.g. iPhone 15 Pro, Pixel 8)' })
  @IsString()
  @IsOptional()
  model?: string;

  @ApiPropertyOptional({ description: 'Operating system version' })
  @IsString()
  @IsOptional()
  osVersion?: string;

  @ApiPropertyOptional({ description: 'Installed mobile app build version' })
  @IsString()
  @IsOptional()
  appVersion?: string;

  @ApiPropertyOptional({ description: 'Push notification device token' })
  @IsString()
  @IsOptional()
  pushToken?: string;

  @ApiPropertyOptional({ enum: ['expo', 'apns', 'fcm'], default: 'expo' })
  @IsString()
  @IsOptional()
  pushProvider?: PushProvider;
}

export class RegisterPushTokenDto {
  @ApiProperty({ description: 'Device ID associated with this push token' })
  @IsString()
  @IsNotEmpty()
  deviceId!: string;

  @ApiProperty({ description: 'Push notification token' })
  @IsString()
  @IsNotEmpty()
  token!: string;

  @ApiProperty({ enum: ['expo', 'apns', 'fcm'], default: 'expo' })
  @IsString()
  @IsNotEmpty()
  provider!: PushProvider;
}

export class UpdateNotificationPreferenceDto {
  @ApiProperty({ enum: ['approvals', 'leads', 'deals', 'messages', 'system_alerts', 'general'] })
  @IsString()
  @IsNotEmpty()
  category!: NotificationCategory;

  @ApiPropertyOptional({ default: true })
  @IsBoolean()
  @IsOptional()
  pushEnabled?: boolean;

  @ApiPropertyOptional({ default: true })
  @IsBoolean()
  @IsOptional()
  emailEnabled?: boolean;

  @ApiPropertyOptional({ default: true })
  @IsBoolean()
  @IsOptional()
  inAppEnabled?: boolean;

  @ApiPropertyOptional({ description: 'HH:mm format', example: '22:00' })
  @IsString()
  @IsOptional()
  quietHoursStart?: string;

  @ApiPropertyOptional({ description: 'HH:mm format', example: '07:00' })
  @IsString()
  @IsOptional()
  quietHoursEnd?: string;
}

export class MobileDraftItemDto {
  @ApiProperty({ description: 'Client-generated UUID for the offline draft' })
  @IsString()
  @IsNotEmpty()
  clientDraftId!: string;

  @ApiProperty({ enum: ['lead', 'deal_note', 'approval_response', 'task', 'communication'] })
  @IsString()
  @IsNotEmpty()
  entityType!: SyncEntityType;

  @ApiProperty({ enum: ['create', 'update', 'delete'] })
  @IsString()
  @IsNotEmpty()
  action!: SyncAction;

  @ApiProperty({ description: 'Draft payload containing entity fields' })
  @IsObject()
  draftPayload!: Record<string, any>;

  @ApiProperty({ description: 'ISO 8601 timestamp when draft was created offline' })
  @IsString()
  @IsNotEmpty()
  clientCreatedAt!: string;
}

export class SyncDraftBatchDto {
  @ApiProperty({ description: 'Originating device ID' })
  @IsString()
  @IsNotEmpty()
  deviceId!: string;

  @ApiProperty({ type: [MobileDraftItemDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => MobileDraftItemDto)
  drafts!: MobileDraftItemDto[];
}

export class ResolveConflictDto {
  @ApiProperty({ enum: ['server_wins', 'client_wins'] })
  @IsString()
  @IsNotEmpty()
  strategy!: 'server_wins' | 'client_wins';
}

export class SendPushTestDto {
  @ApiPropertyOptional({ description: 'Target user ID, defaults to calling user' })
  @IsString()
  @IsOptional()
  userId?: string;

  @ApiProperty({ example: 'Test Notification' })
  @IsString()
  @IsNotEmpty()
  title!: string;

  @ApiProperty({ example: 'This is a test notification from FlowReach AI' })
  @IsString()
  @IsNotEmpty()
  body!: string;

  @ApiPropertyOptional({ example: 'flowreach://dashboard' })
  @IsString()
  @IsOptional()
  deepLink?: string;

  @ApiPropertyOptional({ enum: ['approvals', 'leads', 'deals', 'messages', 'system_alerts', 'general'] })
  @IsString()
  @IsOptional()
  category?: NotificationCategory;
}
