import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { createValidationPipe } from './validation';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { configureFrontend } from './frontend';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  configureFrontend(app);
  app.setGlobalPrefix('api');
  app.enableCors({
    origin: (process.env.FRONTEND_ORIGINS ?? 'http://localhost:5173')
      .split(',').map((origin) => origin.trim()).filter(Boolean),
    methods: ['GET', 'POST', 'PATCH', 'DELETE'],
    credentials: true,
  });
  app.useGlobalPipes(createValidationPipe());
  app.enableShutdownHooks();
  await app.listen(Number(process.env.PORT ?? 3000), '0.0.0.0');
}

bootstrap().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
