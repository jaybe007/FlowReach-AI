import {
  IsString,
  IsOptional,
  IsBoolean,
  IsNumber,
  IsEnum,
  MinLength,
  MaxLength,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class ConfigureBotDto {
  @ApiProperty({ description: 'Display name of the Telegram Bot' })
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  botName!: string;

  @ApiProperty({ description: 'Official Telegram Bot username (without @)' })
  @IsString()
  @MinLength(3)
  @MaxLength(100)
  botUsername!: string;

  @ApiProperty({ description: 'BotFather API token' })
  @IsString()
  @MinLength(10)
  botToken!: string;

  @ApiPropertyOptional({ description: 'Custom Webhook URL for public ingress' })
  @IsOptional()
  @IsString()
  webhookUrl?: string;
}

export class ConfirmTelegramLinkDto {
  @ApiProperty({ description: 'Cryptographic linking token generated from web dashboard' })
  @IsString()
  token!: string;

  @ApiProperty({ description: 'Numeric Telegram User ID' })
  @IsString()
  telegramUserId!: string;

  @ApiPropertyOptional({ description: 'Telegram Username' })
  @IsOptional()
  @IsString()
  telegramUsername?: string;

  @ApiPropertyOptional({ description: 'Telegram First Name' })
  @IsOptional()
  @IsString()
  telegramFirstName?: string;

  @ApiPropertyOptional({ description: 'Telegram Last Name' })
  @IsOptional()
  @IsString()
  telegramLastName?: string;
}

export class SwitchTelegramOrganisationDto {
  @ApiProperty({ description: 'Target Organisation ID to switch active context to' })
  @IsString()
  organisationId!: string;
}

export class UpdateTelegramPreferencesDto {
  @ApiPropertyOptional({ description: 'Notify on new lead assignments' })
  @IsOptional()
  @IsBoolean()
  leadAssignments?: boolean;

  @ApiPropertyOptional({ description: 'Notify on task reminders and overdue items' })
  @IsOptional()
  @IsBoolean()
  taskReminders?: boolean;

  @ApiPropertyOptional({ description: 'Notify on sales pipeline updates' })
  @IsOptional()
  @IsBoolean()
  pipelineChanges?: boolean;

  @ApiPropertyOptional({ description: 'Notify on discovery search completions' })
  @IsOptional()
  @IsBoolean()
  discoveryCompletions?: boolean;

  @ApiPropertyOptional({ description: 'Enable quiet hours silencing' })
  @IsOptional()
  @IsBoolean()
  quietHoursEnabled?: boolean;

  @ApiPropertyOptional({ description: 'Quiet hours start time (HH:MM)' })
  @IsOptional()
  @IsString()
  quietHoursStart?: string;

  @ApiPropertyOptional({ description: 'Quiet hours end time (HH:MM)' })
  @IsOptional()
  @IsString()
  quietHoursEnd?: string;
}

export class SendTelegramMessageDto {
  @ApiProperty({ description: 'Target Chat ID' })
  @IsString()
  chatId!: string;

  @ApiProperty({ description: 'Message Text Content' })
  @IsString()
  text!: string;

  @ApiPropertyOptional({ description: 'Parse Mode (MarkdownV2 or HTML)' })
  @IsOptional()
  @IsString()
  parseMode?: 'HTML' | 'MarkdownV2';

  @ApiPropertyOptional({ description: 'Interactive Inline Keyboard Markup' })
  @IsOptional()
  replyMarkup?: any;
}
