# Практична робота № 11
## Автоматизоване тестування та документування API

**Виконала:** Гільманова Орина
**Варіант:** 5 — Онлайн-аптека
**Розділ Swagger:** `Фармацевтичний каталог` · **Тестовані сутності:** `MedicinesService`, `MedicinesController`
**Граничний випадок валідації:** прострочена дата / невалідний формат дозування

Проєкт продовжує ПР № 6–7 (Request Pipeline, TypeORM + PostgreSQL, пагінація, Soft Delete).

## Що додано

| Рівень | Реалізація | Файли |
|---|---|---|
| 1 | Unit-тести сервісу з mock-репозиторієм (create, findOne ✓/✗, findAll, update, remove, restore) | `src/medicines/medicines.service.spec.ts` |
| 1 | Swagger на `/api/docs`, `@ApiTags`, `@ApiOperation` | `src/app.setup.ts`, `medicines.controller.ts` |
| 2 | Unit-тести контролера з mock-сервісом | `src/medicines/medicines.controller.spec.ts` |
| 2 | `@ApiProperty` для всіх полів DTO, `@ApiResponse` (200/201/204/400/401/404), `.addBearerAuth()` + `@ApiBearerAuth()` | `dto/*.ts`, контролер |
| 2 | Coverage: `npm run test:cov` | `package.json` (jest) |
| 3 | E2E (supertest): 201, 400 (масив повідомлень), 401 без токена, пагінація, Soft Delete/restore | `test/medicines.e2e-spec.ts` |
| 3 | Експорт OpenAPI JSON: `/api/docs-json` | автоматично |
| Бонус | Multi-stage `Dockerfile`, `.dockerignore`, сервіс `api` у `docker-compose.yml` | корінь проєкту |

### Граничні випадки варіанта 5
- **Прострочена дата:** власний валідатор `@IsNotExpired()` (`src/common/validators/`) — дата придатності не може бути в минулому.
- **Невалідний формат дозування:** `dosageMg` — `@IsInt() @IsPositive()`, тому `"500mg"`, `2.5` та `-10` відхиляються.
- Перевіряється у `create-medicine.dto.spec.ts`, `is-not-expired.validator.spec.ts` та в E2E.

### Авторизація (JWT)
- `POST /auth/login` `{ "username": "admin", "password": "admin123" }` → `{ "access_token": "..." }` (облікові дані та секрет задаються змінними `ADMIN_USER`, `ADMIN_PASSWORD`, `JWT_SECRET`; значення за замовчуванням — лише для навчання).
- Захищені (`JwtAuthGuard`, `@ApiBearerAuth()`): `POST`, `PATCH`, `DELETE`, `PATCH :id/restore`. `GET`-маршрути публічні.
- У Swagger UI: **Authorize** → вставити `access_token` → захищені запити виконуються з заголовком `Authorization: Bearer ...`.

## Запуск

```bash
docker compose up -d            # PostgreSQL
npm install
npm run start:dev               # http://localhost:3000, Swagger: /api/docs

npm test                        # unit-тести
npm run test:cov                # + покриття (HTML: coverage/lcov-report/index.html)
npm run test:e2e                # E2E
```

Повний стек у контейнерах (бонус): `docker compose --profile app up -d --build`.

### Про E2E-тести
E2E піднімає реальний HTTP-конвеєр (`AuthModule` + `MedicinesModule`, ті самі pipes/filters/interceptors через `configureApp()`), але `Repository<MedicineEntity>` підмінено in-memory реалізацією. Тому тести не потребують запущеної БД і детерміновані; взаємодія з PostgreSQL перевіряється вручну через `requests.http`.

### Скриншоти (додайте перед здачею)
> - термінал `npm test` та `npm run test:cov` (таблиця покриття) + HTML-звіт `coverage/lcov-report/index.html`;
> - термінал `npm run test:e2e`;
> - Swagger UI `/api/docs` (розділ «Фармацевтичний каталог», кнопка Authorize, виконаний захищений запит);
> - `/api/docs-json`;
> - (бонус) публічне посилання на Swagger після деплою.

## Бонус: деплой
Образ збирається `docker build -t pharmacy-api .`. Для Render/Railway/Koyeb: створити PostgreSQL-інстанс, у змінних середовища сервісу задати `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`, `JWT_SECRET`, `ADMIN_USER`, `ADMIN_PASSWORD`, `PORT`. Додаток читає `PORT` з оточення. Публічне посилання потрібно додати сюди після розгортання: `https://<your-service>/api/docs`.
> Примітка: у `app.module.ts` увімкнено `synchronize: true` (навчальний режим); для реального production потрібні міграції.

## Відповіді на контрольні питання

1. **Unit / Integration / E2E.** Unit перевіряє одну одиницю (метод сервісу) в ізоляції, із замоканими залежностями — швидко й точково. Integration перевіряє взаємодію кількох реальних компонентів (наприклад, сервіс + справжня БД). E2E проходить увесь шлях запиту через HTTP (pipes, guards, контролер, filters) так, як це робить клієнт; найповільніші, але найближчі до реальності.
2. **Мокування** замінює реальні залежності (репозиторій, мережу) керованими об'єктами: тест не залежить від БД, швидкий, детермінований, дозволяє змоделювати рідкісні ситуації (помилки, `null`) і перевірити виклики (`toHaveBeenCalledWith`).
3. **`Test.createTestingModule()`** будує ізольований DI-модуль лише з потрібними провайдерами. **`getRepositoryToken(Entity)`** повертає токен, під яким NestJS реєструє `Repository<Entity>`; саме під ним підставляють mock замість справжнього репозиторію.
4. **AAA:** *Arrange* — підготовка даних і моків; *Act* — виклик тестованого методу; *Assert* — перевірка результату та побічних ефектів.
5. **`supertest`** отримує `app.getHttpServer()` — Node `http.Server` — і сам прив'язує його до тимчасового ефемерного порту (або викликає обробник напряму), тому фіксований порт не потрібен і конфліктів портів немає.
6. **Code Coverage** — частка коду, виконаного тестами: *Statements* (оператори), *Branches* (гілки `if/else`, `?:`, `&&`), *Functions* (викликані функції), *Lines* (рядки). Високе покриття не гарантує якості тестів, але низьке показує невипробувані ділянки.
7. **OpenAPI** — стандарт машинозчитуваного опису REST API (шляхи, параметри, схеми, відповіді, безпека). Автогенерація через Swagger дає актуальну інтерактивну документацію, спробу запитів із браузера, JSON-специфікацію для генерації клієнтів/тестів і не розходиться з кодом.
8. **Декоратори `@nestjs/swagger`:** `@ApiTags`, `@ApiOperation`, `@ApiResponse`, `@ApiParam`, `@ApiQuery`, `@ApiBearerAuth`, `@ApiProperty` / `@ApiPropertyOptional` (для DTO), `@ApiBody`.
9. **Multi-stage build:** у фінальний образ потрапляють лише `dist` і production-залежності, без компілятора, dev-пакетів і вихідного коду. Образ менший, швидше завантажується, має меншу поверхню атаки і краще кешується.
