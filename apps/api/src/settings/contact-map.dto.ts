import { Transform } from 'class-transformer';
import { IsBoolean, IsInt, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';

/** The map on the contact page: a place/coordinates, optionally a Google "Embed a map" link. */
export class ContactMapDto {
  @IsBoolean()
  enabled!: boolean;

  /** Address, place name or "lat,lng" — used for the map and the directions link. */
  @IsString()
  @MaxLength(200)
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  location!: string;

  /** Optional src (or the whole <iframe> code) from Google Maps → Share → Embed a map. */
  @IsOptional()
  @IsString()
  @MaxLength(4000)
  embed?: string;

  @IsOptional()
  @IsInt()
  @Min(3)
  @Max(20)
  zoom?: number;
}
