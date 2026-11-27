import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { MedicineEntity } from './entities/medicine.entity';
import { MedicinesController } from './medicines.controller';
import { MedicinesService } from './medicines.service';

@Module({
  imports: [TypeOrmModule.forFeature([MedicineEntity])],
  controllers: [MedicinesController],
  providers: [MedicinesService],
})
export class MedicinesModule {}
