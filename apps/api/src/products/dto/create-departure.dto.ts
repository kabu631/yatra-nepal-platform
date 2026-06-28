import { IsDateString, IsEnum, IsInt, IsOptional, Min } from 'class-validator';
import { Currency } from '@prisma/client';

export class CreateDepartureDto {
  @IsDateString()
  startDate!: string;

  @IsDateString()
  endDate!: string;

  @IsInt()
  @Min(1)
  totalSlots!: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  priceAmount?: number; // NPR paisa, overrides product base price when set

  @IsOptional()
  @IsEnum(Currency)
  priceCurrency?: Currency;

  @IsOptional()
  @IsInt()
  @Min(0)
  foreignPriceAmount?: number; // USD cents, overrides product foreignPriceAmount when set
}
