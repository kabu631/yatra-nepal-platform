import { Type } from 'class-transformer';
import { IsBoolean, IsDate, IsEnum, IsInt, IsOptional, IsString, Matches, Max, MaxLength, Min, MinLength } from 'class-validator';
import { DiscountType } from '@prisma/client';

export class CreatePromoDto {
  @IsString()
  @MinLength(3)
  @MaxLength(32)
  @Matches(/^[A-Za-z0-9_-]+$/, { message: 'code may only use letters, numbers, hyphens and underscores' })
  code!: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  description?: string;

  @IsEnum(DiscountType)
  discountType!: DiscountType;

  /** PERCENT: 1–100. FIXED: NPR paisa (fixed codes apply to NPR bookings only). */
  @IsInt()
  @Min(1)
  @Max(10_000_000)
  discountValue!: number;

  /** NPR paisa. Codes with a minimum apply to NPR bookings only. */
  @IsOptional()
  @IsInt()
  @Min(0)
  minBookingAmount?: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  maxUses?: number;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @IsOptional()
  @Type(() => Date)
  @IsDate()
  expiresAt?: Date;
}
