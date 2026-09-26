import { PartialType } from '@nestjs/mapped-types';
import { IsBoolean, IsOptional } from 'class-validator';
import { CreateProductDto } from './create-product.dto';

export class UpdateProductDto extends PartialType(CreateProductDto) {
  /** Lets admins hide a listing or bring a hidden one back. */
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}
