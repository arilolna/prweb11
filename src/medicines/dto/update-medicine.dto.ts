import { PartialType } from '@nestjs/swagger';
import { CreateMedicineDto } from './create-medicine.dto';

// PartialType з @nestjs/swagger: усі поля стають необов'язковими,
// при цьому зберігаються і валідатори, і OpenAPI-метадані CreateMedicineDto
export class UpdateMedicineDto extends PartialType(CreateMedicineDto) {}
