import { Type } from 'class-transformer';
import { IsEmail, IsIn, IsInt, IsNotEmpty, IsObject, IsOptional, IsString, Max, Min, MinLength } from 'class-validator';

export class CreateBookingDto {
  @IsString()
  @IsNotEmpty()
  departureId!: string;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(20)
  numberOfTravelers!: number;

  @IsEmail()
  contactEmail!: string;

  @IsString()
  @MinLength(7)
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
