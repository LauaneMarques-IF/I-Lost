import { IsDateString, IsEnum, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';
import { ItemCategory, ItemType } from '../../generated/prisma/client.js';

export class CreateItemDto {
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  title!: string;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  description?: string;

  @IsEnum(ItemType)
  type!: ItemType;

  @IsEnum(ItemCategory)
  category!: ItemCategory;

  @IsString()
  @MinLength(2)
  @MaxLength(160)
  location!: string;

  @IsDateString()
  occurredAt!: string;
}
