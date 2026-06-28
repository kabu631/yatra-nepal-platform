import { Type } from 'class-transformer';
import { IsDateString, IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class BusSearchDto {
  @IsString()
  @IsNotEmpty()
  fromCity!: string;

  @IsString()
  @IsNotEmpty()
  toCity!: string;

  @IsDateString()
  departureDate!: string;

  // Filter parameters
  @Type(() => Number)
  @IsOptional()
  maxPrice?: number;

  @IsString()
  @IsOptional()
  busClass?: string;
}
