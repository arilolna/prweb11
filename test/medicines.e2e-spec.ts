import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { randomUUID } from 'crypto';
import * as request from 'supertest';
import { configureApp, setupSwagger } from '../src/app.setup';
import { AuthModule } from '../src/auth/auth.module';
import { MedicineEntity } from '../src/medicines/entities/medicine.entity';
import { MedicinesModule } from '../src/medicines/medicines.module';

/**
 * Проста in-memory реалізація потрібної частини Repository<MedicineEntity>.
 * Дає змогу виконувати E2E без PostgreSQL, але перевіряє весь HTTP-конвеєр:
 * middleware/pipes/guards/controllers/filters/interceptors.
 */
class InMemoryMedicineRepository {
  private rows: any[] = [];

  create(dto: any) {
    return { ...dto };
  }

  async save(entity: any) {
    if (!entity.id) {
      const now = new Date();
      entity.id = randomUUID();
      entity.createdAt = now;
      entity.updatedAt = now;
      entity.deletedAt = null;
      this.rows.push(entity);
    } else {
      entity.updatedAt = new Date();
    }
    return entity;
  }

  async findOneBy({ id }: { id: string }) {
    return this.rows.find((r) => r.id === id && !r.deletedAt) ?? null;
  }

  async findOne({ where: { id } }: any) {
    return this.rows.find((r) => r.id === id) ?? null; // withDeleted
  }

  async findAndCount({ where, order, skip, take }: any) {
    let items = this.rows.filter((r) => !r.deletedAt);
    if (where?.title) {
      const needle = String(where.title.value).replace(/^%|%$/g, '').toLowerCase();
      items = items.filter((r) => r.title.toLowerCase().includes(needle));
    }
    const [field, dir] = Object.entries(order)[0] as [string, string];
    items = [...items].sort((a, b) =>
      (a[field] > b[field] ? 1 : a[field] < b[field] ? -1 : 0) * (dir === 'ASC' ? 1 : -1),
    );
    return [items.slice(skip, skip + take), items.length];
  }

  async softDelete(id: string) {
    const row = this.rows.find((r) => r.id === id);
    if (row) row.deletedAt = new Date();
  }

  async restore(id: string) {
    const row = this.rows.find((r) => r.id === id);
    if (row) row.deletedAt = null;
  }
}

describe('MedicinesController (e2e)', () => {
  let app: INestApplication;
  let token: string;

  const validBody = {
    title: '  Парацетамол 500  ',
    price: 45.5,
    dosageMg: 500,
    isPrescriptionRequired: false,
    expirationDate: '2099-05-31',
  };
  const auth = () => ({ Authorization: `Bearer ${token}` });

  beforeAll(async () => {
    const moduleFixture = await Test.createTestingModule({
      imports: [AuthModule, MedicinesModule],
    })
      .overrideProvider(getRepositoryToken(MedicineEntity))
      .useValue(new InMemoryMedicineRepository())
      .compile();

    app = moduleFixture.createNestApplication();
    configureApp(app);
    setupSwagger(app);
    await app.init();

    const login = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ username: 'admin', password: 'admin123' })
      .expect(200);
    token = login.body.access_token;
  });

  afterAll(async () => {
    await app.close();
  });

  describe('Авторизація', () => {
    it('/auth/login (POST) - невірний пароль [401]', () =>
      request(app.getHttpServer())
        .post('/auth/login')
        .send({ username: 'admin', password: 'wrong' })
        .expect(401));

    it('/medicines (POST) - без токена [401 Unauthorized]', () =>
      request(app.getHttpServer()).post('/medicines').send(validBody).expect(401));

    it('/medicines/:id (DELETE) - без токена [401 Unauthorized]', () =>
      request(app.getHttpServer()).delete(`/medicines/${randomUUID()}`).expect(401));

    it('/medicines (POST) - недійсний токен [401]', () =>
      request(app.getHttpServer())
        .post('/medicines')
        .set('Authorization', 'Bearer not.a.token')
        .send(validBody)
        .expect(401));
  });

  describe('Створення та валідація', () => {
    it('/medicines (POST) - валідні дані [201 Created], пробіли обрізано', async () => {
      const res = await request(app.getHttpServer())
        .post('/medicines')
        .set(auth())
        .send(validBody)
        .expect(201);

      expect(res.body).toMatchObject({
        title: 'Парацетамол 500',
        price: 45.5,
        dosageMg: 500,
        isPrescriptionRequired: false,
        expirationDate: '2099-05-31',
      });
      expect(res.body.id).toEqual(expect.any(String));
      expect(res.headers['x-response-time']).toBeDefined();
    });

    it('/medicines (POST) - некоректні дані [400] з масивом повідомлень', async () => {
      const res = await request(app.getHttpServer())
        .post('/medicines')
        .set(auth())
        .send({ title: '', price: -10 })
        .expect(400);

      expect(res.body.success).toBe(false);
      expect(Array.isArray(res.body.message)).toBe(true);
      expect(res.body.message.length).toBeGreaterThan(1);
    });

    it('/medicines (POST) - прострочена дата [400]', async () => {
      const res = await request(app.getHttpServer())
        .post('/medicines')
        .set(auth())
        .send({ ...validBody, expirationDate: '2020-01-01' })
        .expect(400);

      expect(res.body.message.join(' ')).toMatch(/expirationDate/);
    });

    it('/medicines (POST) - дозування у форматі "500mg" [400]', async () => {
      const res = await request(app.getHttpServer())
        .post('/medicines')
        .set(auth())
        .send({ ...validBody, dosageMg: '500mg' })
        .expect(400);

      expect(res.body.message.join(' ')).toMatch(/dosageMg/);
    });

    it('/medicines (POST) - зайве поле [400] (forbidNonWhitelisted)', () =>
      request(app.getHttpServer())
        .post('/medicines')
        .set(auth())
        .send({ ...validBody, hackerField: 'x' })
        .expect(400));
  });

  describe('Читання, пагінація, Soft Delete', () => {
    let id: string;

    beforeAll(async () => {
      for (const title of ['Ібупрофен 200', 'Амоксицилін 250', 'Аспірин Кардіо']) {
        await request(app.getHttpServer())
          .post('/medicines')
          .set(auth())
          .send({ ...validBody, title })
          .expect(201);
      }
      const res = await request(app.getHttpServer())
        .post('/medicines')
        .set(auth())
        .send({ ...validBody, title: 'Лоратадин 10' })
        .expect(201);
      id = res.body.id;
    });

    it('/medicines (GET) - пагінація повертає рівно limit записів і meta', async () => {
      const res = await request(app.getHttpServer()).get('/medicines?page=1&limit=3').expect(200);

      expect(res.body.data).toHaveLength(3);
      expect(res.body.meta).toMatchObject({ page: 1, limit: 3 });
      expect(res.body.meta.total).toBeGreaterThanOrEqual(5);
      expect(res.body.meta.totalPages).toBe(Math.ceil(res.body.meta.total / 3));
    });

    it('/medicines (GET) - пошук за назвою', async () => {
      const res = await request(app.getHttpServer()).get('/medicines?search=ібупр').expect(200);

      expect(res.body.data).toHaveLength(1);
      expect(res.body.data[0].title).toBe('Ібупрофен 200');
    });

    it('/medicines (GET) - некоректні параметри [400]', () =>
      request(app.getHttpServer()).get('/medicines?page=0&sortBy=password').expect(400));

    it('/medicines/:id (GET) - не UUID [400], невідомий UUID [404]', async () => {
      await request(app.getHttpServer()).get('/medicines/abc').expect(400);
      await request(app.getHttpServer()).get(`/medicines/${randomUUID()}`).expect(404);
    });

    it('DELETE → зникає з видачі → restore → повертається', async () => {
      await request(app.getHttpServer()).delete(`/medicines/${id}`).set(auth()).expect(204);
      await request(app.getHttpServer()).get(`/medicines/${id}`).expect(404);

      await request(app.getHttpServer())
        .patch(`/medicines/${id}/restore`)
        .set(auth())
        .expect(200)
        .expect({ message: 'Сутність успішно відновлена' });

      await request(app.getHttpServer()).get(`/medicines/${id}`).expect(200);
    });

    it('/medicines/:id (PATCH) - часткове оновлення', async () => {
      const res = await request(app.getHttpServer())
        .patch(`/medicines/${id}`)
        .set(auth())
        .send({ price: 49.9 })
        .expect(200);

      expect(res.body.price).toBe(49.9);
    });
  });

  describe('OpenAPI', () => {
    it('/api/docs-json - специфікація містить маршрути та Bearer-схему', async () => {
      const res = await request(app.getHttpServer()).get('/api/docs-json').expect(200);

      expect(res.body.openapi).toMatch(/^3\./);
      expect(res.body.paths['/medicines']).toBeDefined();
      expect(res.body.paths['/medicines/{id}/restore']).toBeDefined();
      expect(res.body.components.securitySchemes.bearer.scheme).toBe('bearer');
      expect(res.body.paths['/medicines'].post.tags).toContain('Фармацевтичний каталог');
    });
  });
});
