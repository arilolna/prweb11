import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsEnum, IsInt, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';

export enum SortField {
  CreatedAt = 'createdAt',
  Title = 'title',
  Price = 'price',
  ExpirationDate = 'expirationDate',
}

export enum SortOrder {
  Asc = 'ASC',
  Desc = 'DESC',
}

export class PaginationQueryDto {
  @ApiPropertyOptional({ description: 'Номер сторінки', default: 1, minimum: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  readonly page: number = 1;

  @ApiPropertyOptional({ description: 'Розмір сторінки', default: 10, minimum: 1, maximum: 100 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  readonly limit: number = 10;

  @ApiPropertyOptional({ description: 'Пошук за назвою (без урахування регістру)', example: 'мол' })
  @IsOptional()
  @IsString()
  @MaxLength(150)
  readonly search?: string;

  @ApiPropertyOptional({ enum: SortField, default: SortField.CreatedAt, description: 'Поле сортування' })
  @IsOptional()
  @IsEnum(SortField, { message: 'sortBy must be one of: createdAt, title, price, expirationDate' })
  readonly sortBy: SortField = SortField.CreatedAt;

  @ApiPropertyOptional({ enum: SortOrder, default: SortOrder.Desc, description: 'Напрям сортування' })
  @IsOptional()
  @IsEnum(SortOrder, { message: 'order must be ASC or DESC' })
  readonly order: SortOrder = SortOrder.Desc;
}
