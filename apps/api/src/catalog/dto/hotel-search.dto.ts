import { Type } from 'class-transformer';
import { IsBoolean, IsDateString, IsInt, IsNotEmpty, IsOptional, IsString, Max, Min } from 'class-validator';

export class HotelSearchDto {
  @IsString()
  @IsNotEmpty()
  location!: string;

  @IsDateString()
  checkIn!: string;

  @IsDateString()
  checkOut!: string;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(10)
  @IsOptional()
  rooms?: number = 1;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(20)
  @IsOptional()
  guests?: number = 1;

  // Filter parameters
  @Type(() => Number)
  @IsInt()
  @IsOptional()
  maxPrice?: number;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(5)
  @IsOptional()
  starRating?: number;

  @Type(() => Boolean)
  @IsBoolean()
  @IsOptional()
  freeCancellation?: boolean;

  // Sorting
  @IsString()
  @IsOptional()
  sortBy?: 'price' | 'star_rating';

  @IsString()
  @IsOptional()
  sortOrder?: 'asc' | 'desc' = 'asc';
}
