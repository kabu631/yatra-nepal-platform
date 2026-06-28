import { IsBoolean, IsOptional, IsString } from 'class-validator';

export class CreateCmsPageDto {
  @IsString() slug!: string;
  @IsString() title!: string;
  @IsString() content!: string;
  @IsOptional() @IsBoolean() isPublished?: boolean;
}
