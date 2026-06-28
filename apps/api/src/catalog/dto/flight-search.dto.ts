import { Type } from 'class-transformer';
import { IsBoolean, IsDateString, IsEnum, IsInt, IsNotEmpty, IsOptional, IsString, Max, Min } from 'class-validator';

export enum FlightTripType {
  ONE_WAY    = 'one-way',
  ROUND_TRIP = 'round-trip',
  MULTI_CITY = 'multi-city',
}

export enum FlightCabinClass {
  ECONOMY  = 'economy',
  PREMIUM  = 'premium',
  BUSINESS = 'business',
  FIRST    = 'first',
}

export class FlightSearchDto {
  @IsEnum(FlightTripType)
  tripType!: FlightTripType;

  @Type(() => Boolean)
  @IsBoolean()
  international!: boolean;

  @IsString()
  @IsNotEmpty()
  origin!: string;

  @IsString()
  @IsNotEmpty()
  destination!: string;

  @IsDateString()
  departureDate!: string;

  @IsDateString()
  @IsOptional()
  returnDate?: string;

  // Flat passenger counts — much easier to pass as GET query params than a nested object
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(9)
  @IsOptional()
  adults?: number = 1;

  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(9)
  @IsOptional()
  children?: number = 0;

  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(9)
  @IsOptional()
  infants?: number = 0;

  @IsEnum(FlightCabinClass)
  @IsOptional()
  cabinClass?: FlightCabinClass;

  // Result filters
  @Type(() => Number)
  @IsInt()
  @IsOptional()
  maxPrice?: number;

  @Type(() => Number)
  @IsInt()
  @IsOptional()
  maxStops?: number;

  @IsString()
  @IsOptional()
  airline?: string;

  // Sort
  @IsString()
  @IsOptional()
  sortBy?: 'price' | 'duration' | 'departure_time';

  @IsString()
  @IsOptional()
  sortOrder?: 'asc' | 'desc' = 'asc';
}
