import { Transform } from 'class-transformer';
import { IsInt, IsOptional, IsString, Max, MaxLength, Min, MinLength } from 'class-validator';
import { trimString } from '../../common/normalize';

export class CreateReviewDto {
  @IsString()
  packageId!: string;

  @IsInt()
  @Min(1)
  @Max(5)
  rating!: number;

  @IsOptional()
  @Transform(trimString)
  @IsString()
  @MaxLength(120)
  title?: string;

  @Transform(trimString)
  @IsString()
  @MinLength(10)
  @MaxLength(3000)
  body!: string;
}
