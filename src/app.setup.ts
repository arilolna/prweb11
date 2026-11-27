import { INestApplication, ValidationPipe } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { GlobalExceptionFilter } from './common/filters/http-exception.filter';
import { TimingInterceptor } from './common/interceptors/timing.interceptor';
import { TrimPipe } from './common/pipes/trim.pipe';

/** Єдина конфігурація конвеєра запитів: використовується і в main.ts, і в E2E-тестах. */
export function configureApp(app: INestApplication): void {
  // Порядок важливий: спочатку TrimPipe (санітизація), потім ValidationPipe
  app.useGlobalPipes(
    new TrimPipe(),
    new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }),
  );
  app.useGlobalFilters(new GlobalExceptionFilter());
  app.useGlobalInterceptors(new TimingInterceptor());
}

export function setupSwagger(app: INestApplication): void {
  const config = new DocumentBuilder()
    .setTitle('Online Pharmacy API')
    .setDescription('Технічна документація REST API онлайн-аптеки (варіант 5)')
    .setVersion('1.0')
    .addBearerAuth()
    .build();

  const document = SwaggerModule.createDocument(app, config);
  // UI: /api/docs, специфікація OpenAPI у JSON: /api/docs-json
  SwaggerModule.setup('api/docs', app, document);
}
