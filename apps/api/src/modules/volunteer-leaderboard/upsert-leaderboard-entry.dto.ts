import { IsString, IsNotEmpty, IsOptional } from 'class-validator';
import { Transform } from 'class-transformer';

export class UpsertLeaderboardEntryDto {
  @IsString()
  @IsNotEmpty()
  month: string;

  @Transform(({ value }) => String(value ?? ''))
  @IsString()
  @IsNotEmpty()
  rank: string;

  @IsString()
  @IsNotEmpty()
  name: string;

  @IsString()
  @IsNotEmpty()
  role: string;

  @Transform(({ value }) => String(value ?? '0'))
  @IsString()
  workshops: string;

  @Transform(({ value }) => String(value ?? '0'))
  @IsString()
  hours: string;

  @IsOptional()
  @Transform(({ value }) => (value === '' ? undefined : value))
  @IsString()
  linkedin?: string;

  @IsOptional()
  @Transform(({ value }) => (value === '' ? undefined : value))
  @IsString()
  instagram?: string;
}
