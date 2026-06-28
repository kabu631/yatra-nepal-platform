import {
  IsArray,
  IsEnum,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  Min,
  MinLength,
} from 'class-validator';
import { ServiceCategory, Currency } from '@prisma/client';

export class CreateProductDto {
  @IsString()
  supplierId!: string;

  @IsString()
  @MinLength(2)
  title!: string;

  @IsOptional()
  @IsString()
  slug?: string; // auto-generated from title if omitted

  @IsEnum(ServiceCategory)
  category!: ServiceCategory;

  @IsString()
  @MinLength(10)
  description!: string;

  @IsString()
  location!: string;

  @IsOptional()
  @IsNumber()
  latitude?: number;

  @IsOptional()
  @IsNumber()
  longitude?: number;

  @IsInt()
  @Min(1)
  durationDays!: number;

  @IsInt()
  @Min(0)
  priceAmount!: number; // paisa (NPR) for Nepali nationals

  @IsOptional()
  @IsEnum(Currency)
  priceCurrency?: Currency;

  @IsOptional()
  @IsInt()
  @Min(0)
  foreignPriceAmount?: number; // USD cents for international visitors

  @IsInt()
  @Min(1)
  maxGroupSize!: number;

  @IsArray()
  @IsString({ each: true })
  images!: string[];

  @IsArray()
  @IsString({ each: true })
  highlights!: string[];

  @IsOptional()
  @IsInt()
  @Min(0)
  permitFeePerDayAmount?: number; // NPR paisa per person per day; omit if no permit required

  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(100)
  commissionPercent?: number; // overrides supplier default when set
}
