import { Transform, Type } from 'class-transformer';
import { IsEmail, IsIn, IsInt, IsNotEmpty, IsObject, IsOptional, IsString, Matches, Max, Min } from 'class-validator';

export class CreateBookingDto {
  @IsString()
  @IsNotEmpty()
  departureId!: string;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(50)
  numberOfTravelers!: number;

  @Transform(({ value }) => typeof value === 'string' ? value.trim().toLowerCase() : value)
  @IsEmail()
  contactEmail!: string;

  @IsString()
  @Matches(/^\+?[0-9\s\-()]{7,20}$/, {
    message: 'Contact phone must be a valid phone number (e.g. +977 9800000000)',
  })
  contactPhone!: string;

  @IsOptional()
  @IsString()
  notes?: string;

  @IsOptional()
  @IsIn(['NEPALI', 'INTERNATIONAL'])
  pricingTier?: 'NEPALI' | 'INTERNATIONAL';

  @IsOptional()
  @IsString()
  promoCode?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  loyaltyPointsToRedeem?: number;

  @IsOptional()
  @IsObject()
  selection?: Record<string, unknown>;
}
