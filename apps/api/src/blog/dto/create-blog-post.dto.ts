import { IsArray, IsBoolean, IsOptional, IsString } from 'class-validator';

export class CreateBlogPostDto {
  @IsString() title!: string;
  @IsString() slug!: string;
  @IsOptional() @IsString() excerpt?: string;
  @IsString() content!: string;
  @IsOptional() @IsString() featuredImage?: string;
  @IsOptional() @IsString() category?: string;
  @IsOptional() @IsArray() @IsString({ each: true }) tags?: string[];
  @IsOptional() @IsBoolean() isPublished?: boolean;
}
