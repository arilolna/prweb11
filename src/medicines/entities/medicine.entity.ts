import { ApiProperty } from '@nestjs/swagger';
import {
  Column,
  CreateDateColumn,
  DeleteDateColumn,
  Entity,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

@Entity('medicines')
export class MedicineEntity {
  @ApiProperty({ example: 'e4b1a37c-501b-4f4d-a2f2-c9a174092b61', format: 'uuid' })
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ApiProperty({ example: 'Парацетамол 500' })
  @Column({ type: 'varchar', length: 150 })
  title: string;

  // decimal у PostgreSQL повертається драйвером pg як рядок, напр. "45.50"
  @ApiProperty({ example: '45.50', description: 'decimal(10,2); pg повертає рядок' })
  @Column({ type: 'decimal', precision: 10, scale: 2 })
  price: number;

  @ApiProperty({ example: 500 })
  @Column({ type: 'integer' })
  dosageMg: number;

  @ApiProperty({ example: false })
  @Column({ type: 'boolean' })
  isPrescriptionRequired: boolean;

  @ApiProperty({ example: '2028-05-31', format: 'date' })
  @Column({ type: 'date' })
  expirationDate: string;

  @ApiProperty()
  @CreateDateColumn({ type: 'timestamp with time zone' })
  createdAt: Date;

  @ApiProperty()
  @UpdateDateColumn({ type: 'timestamp with time zone' })
  updatedAt: Date;

  @ApiProperty({ nullable: true, type: String, format: 'date-time' })
  @DeleteDateColumn({ type: 'timestamp with time zone', nullable: true })
  deletedAt: Date | null;
}
