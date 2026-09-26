import { Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, IsString, MaxLength, Min, MinLength } from 'class-validator';

export class ValidatePromoDto {
  @IsString()
  @MinLength(1)
  @MaxLength(40)
  code!: string;

  /** Booking subtotal in the smallest unit of `currency`. */
  @Type(() => Number)
  @IsInt()
  @Min(0)
  bookingAmount!: number;

  @IsOptional()
  @IsIn(['NPR', 'USD'])
  currency?: 'NPR' | 'USD';
}
