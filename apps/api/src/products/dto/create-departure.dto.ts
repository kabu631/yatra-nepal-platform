import { IsDateString, IsEnum, IsInt, IsOptional, Max, Min } from 'class-validator';
import { Currency } from '@prisma/client';

export class CreateDepartureDto {
  @IsDateString()
  startDate!: string;

  @IsDateString()
  endDate!: string;

  @IsInt()
  @Min(1)
  @Max(10000)
  totalSlots!: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(1_000_000_000)
  priceAmount?: number; // NPR paisa, overrides product base price when set

  @IsOptional()
  @IsEnum(Currency)
  priceCurrency?: Currency;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(1_000_000_000)
  foreignPriceAmount?: number; // USD cents, overrides product foreignPriceAmount when set
}
