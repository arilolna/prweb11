import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiParam,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CreateMedicineDto } from './dto/create-medicine.dto';
import { PaginationQueryDto } from './dto/pagination-query.dto';
import { UpdateMedicineDto } from './dto/update-medicine.dto';
import { MedicineEntity } from './entities/medicine.entity';
import { MedicinesService } from './medicines.service';

const ID_PARAM = { name: 'id', format: 'uuid', description: 'UUID лікарського засобу' };

@ApiTags('Фармацевтичний каталог')
@Controller('medicines')
export class MedicinesController {
  constructor(private readonly medicinesService: MedicinesService) {}

  @Post()
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Додавання нового лікарського засобу (адмін)' })
  @ApiResponse({ status: 201, description: 'Лікарський засіб додано', type: MedicineEntity })
  @ApiResponse({ status: 400, description: 'Некоректні вхідні дані (у т.ч. прострочена дата)' })
  @ApiResponse({ status: 401, description: 'Відсутній або недійсний токен' })
  create(@Body() dto: CreateMedicineDto) {
    return this.medicinesService.create(dto);
  }

  @Get()
  @ApiOperation({ summary: 'Каталог: пагінація, пошук за назвою, сортування' })
  @ApiResponse({ status: 200, description: 'Сторінка записів: { data, meta: { total, page, limit, totalPages } }' })
  @ApiResponse({ status: 400, description: 'Некоректні параметри запиту' })
  findAll(@Query() query: PaginationQueryDto) {
    return this.medicinesService.findAll(query);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Отримання лікарського засобу за ID' })
  @ApiParam(ID_PARAM)
  @ApiResponse({ status: 200, description: 'Знайдено', type: MedicineEntity })
  @ApiResponse({ status: 400, description: 'ID не є коректним UUID' })
  @ApiResponse({ status: 404, description: 'Запис не знайдено' })
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.medicinesService.findOne(id);
  }

  @Patch(':id/restore')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Відновлення м\'яко видаленого запису (адмін)' })
  @ApiParam(ID_PARAM)
  @ApiResponse({ status: 200, description: 'Запис відновлено' })
  @ApiResponse({ status: 401, description: 'Відсутній або недійсний токен' })
  @ApiResponse({ status: 404, description: 'Запис не знайдено' })
  restore(@Param('id', ParseUUIDPipe) id: string) {
    return this.medicinesService.restore(id);
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Часткове оновлення лікарського засобу (адмін)' })
  @ApiParam(ID_PARAM)
  @ApiResponse({ status: 200, description: 'Запис оновлено', type: MedicineEntity })
  @ApiResponse({ status: 400, description: 'Некоректні вхідні дані' })
  @ApiResponse({ status: 401, description: 'Відсутній або недійсний токен' })
  @ApiResponse({ status: 404, description: 'Запис не знайдено' })
  update(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateMedicineDto) {
    return this.medicinesService.update(id, dto);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'М\'яке видалення лікарського засобу (адмін)' })
  @ApiParam(ID_PARAM)
  @ApiResponse({ status: 204, description: 'Запис видалено (soft delete)' })
  @ApiResponse({ status: 401, description: 'Відсутній або недійсний токен' })
  @ApiResponse({ status: 404, description: 'Запис не знайдено' })
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.medicinesService.remove(id);
  }
}
