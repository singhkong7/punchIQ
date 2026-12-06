import { ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import helmet from 'helmet';
import { AppModule } from './app.module';
import { BACKEND_CONFIG, BACKEND_MESSAGES } from './constants';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule);
  const config = app.get(ConfigService);
  const frontendUrl = config.getOrThrow<string>(BACKEND_CONFIG.frontendUrlEnv);
  if (!frontendUrl.trim()) {
    throw new Error(BACKEND_MESSAGES.missingFrontendUrl);
  }

  app.use(helmet());
  app.enableCors({
    origin: frontendUrl,
    credentials: true,
  });
  app.setGlobalPrefix(BACKEND_CONFIG.apiPrefix);
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  const swaggerConfig = new DocumentBuilder()
    .setTitle(BACKEND_CONFIG.swaggerTitle)
    .setDescription(BACKEND_CONFIG.swaggerDescription)
    .setVersion(BACKEND_CONFIG.swaggerVersion)
    .build();
  const document = SwaggerModule.createDocument(app, swaggerConfig);
  SwaggerModule.setup(BACKEND_CONFIG.swaggerPath, app, document);

  const port = Number(config.get(BACKEND_CONFIG.portEnv, String(BACKEND_CONFIG.defaultPort)));
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error(BACKEND_MESSAGES.invalidPort);
  }
  await app.listen(port);
}

void bootstrap();
