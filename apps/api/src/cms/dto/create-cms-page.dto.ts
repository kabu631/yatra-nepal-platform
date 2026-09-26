import { Transform } from 'class-transformer';
import { IsBoolean, IsOptional, IsString, Matches, MaxLength, MinLength } from 'class-validator';
import { trimString } from '../../common/normalize';

export class CreateCmsPageDto {
  @IsString()
  @MaxLength(80)
  @Matches(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, { message: 'slug may only use lowercase letters, numbers and single hyphens' })
  slug!: string;

  @Transform(trimString)
  @IsString()
  @MinLength(2)
  @MaxLength(200)
  title!: string;

  @IsString()
  @MaxLength(200_000)
  content!: string;

  @IsOptional()
  @IsBoolean()
  isPublished?: boolean;
}
