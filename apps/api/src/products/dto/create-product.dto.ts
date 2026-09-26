import {
  ArrayMaxSize,
  IsArray,
  IsEnum,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';

/** Gallery limit per product — keeps pages light and the admin grid manageable. */
export const MAX_PRODUCT_IMAGES = 24;
import { ServiceCategory, Currency } from '@prisma/client';

export class CreateProductDto {
  @IsString()
  supplierId!: string;

  @IsString()
  @MinLength(2)
  @MaxLength(160)
  title!: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  @Matches(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, { message: 'slug may only use lowercase letters, numbers and single hyphens' })
  slug?: string; // auto-generated from title if omitted

  @IsEnum(ServiceCategory)
  category!: ServiceCategory;

  @IsString()
  @MinLength(10)
  @MaxLength(20_000)
  description!: string;

  @IsString()
  @MinLength(2)
  @MaxLength(120)
  location!: string;

  @IsOptional()
  @IsNumber()
  latitude?: number;

  @IsOptional()
  @IsNumber()
  longitude?: number;

  @IsInt()
  @Min(1)
  @Max(365)
  durationDays!: number;

  @IsInt()
  @Min(0)
  @Max(1_000_000_000)
  priceAmount!: number; // paisa (NPR) for Nepali nationals

  @IsOptional()
  @IsEnum(Currency)
  priceCurrency?: Currency;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(1_000_000_000)
  foreignPriceAmount?: number; // USD cents for international visitors

  @IsInt()
  @Min(1)
  @Max(10_000)
  maxGroupSize!: number;

  @IsArray()
  @ArrayMaxSize(MAX_PRODUCT_IMAGES)
  @IsString({ each: true })
  @MaxLength(2048, { each: true })
  images!: string[];

  @IsArray()
  @ArrayMaxSize(30)
  @IsString({ each: true })
  @MaxLength(300, { each: true })
  highlights!: string[];

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(1_000_000_000)
  permitFeePerDayAmount?: number; // NPR paisa per person per day; omit if no permit required

  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(100)
  commissionPercent?: number; // overrides supplier default when set
}
