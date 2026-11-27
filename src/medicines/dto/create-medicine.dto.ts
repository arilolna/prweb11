import { ApiProperty } from '@nestjs/swagger';
import {
  IsBoolean,
  IsDateString,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsPositive,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';
import { IsNotExpired } from '../../common/validators/is-not-expired.validator';

export class CreateMedicineDto {
  @ApiProperty({ description: 'Назва лікарського засобу', example: 'Парацетамол 500', minLength: 2, maxLength: 150 })
  @IsString({ message: 'title має бути рядком' })
  @IsNotEmpty({ message: "title є обов'язковим" })
  @MinLength(2, { message: 'title має містити щонайменше 2 символи' })
  @MaxLength(150, { message: 'title має містити не більше 150 символів' })
  readonly title: string;

  @ApiProperty({ description: 'Ціна в грн (до 2 знаків після коми)', example: 45.5, minimum: 0.01 })
  @IsNumber({ maxDecimalPlaces: 2 }, { message: 'price must be a number (max 2 decimals)' })
  @IsPositive({ message: 'price must be a positive number' })
  readonly price: number;

  @ApiProperty({ description: 'Дозування діючої речовини, мг (ціле число)', example: 500, minimum: 1 })
  @IsInt({ message: 'dosageMg must be an integer number' })
  @IsPositive({ message: 'dosageMg must be a positive number' })
  readonly dosageMg: number;

  @ApiProperty({ description: 'Чи потрібен рецепт для відпуску', example: false })
  @IsBoolean({ message: 'isPrescriptionRequired must be a boolean value' })
  readonly isPrescriptionRequired: boolean;

  @ApiProperty({
    description: 'Кінцева дата придатності (ISO 8601, не може бути в минулому)',
    example: '2028-05-31',
    format: 'date',
  })
  @IsDateString({}, { message: 'expirationDate must be a valid ISO 8601 date string' })
  @IsNotExpired({ message: 'expirationDate must not be in the past (medicine is expired)' })
  readonly expirationDate: string;
}
