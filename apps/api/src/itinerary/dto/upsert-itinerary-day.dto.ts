import { Type } from 'class-transformer';
import { ArrayMaxSize, IsArray, IsInt, IsNotEmpty, IsOptional, IsString, Max, MaxLength, Min, ValidateNested } from 'class-validator';

export class ItineraryDayDto {
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(60)
  dayNumber!: number;

  @IsString()
  @IsNotEmpty()
  @MaxLength(160)
  title!: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(5000)
  description!: string;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(5)
  @IsString({ each: true })
  @MaxLength(20, { each: true })
  meals?: string[];

  @IsOptional()
  @IsString()
  @MaxLength(120)
  accommodation?: string;

  @IsOptional()
  @IsString()
  @MaxLength(60)
  distance?: string;

  @IsOptional()
  @IsString()
  @MaxLength(60)
  elevation?: string;
}

export class UpsertItineraryDto {
  @IsArray()
  @ArrayMaxSize(60)
  @ValidateNested({ each: true })
  @Type(() => ItineraryDayDto)
  days!: ItineraryDayDto[];
}
