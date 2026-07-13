import { ValidationPipe } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import { FastifyAdapter, type NestFastifyApplication } from "@nestjs/platform-fastify";

import { AppModule } from "./app.module";
import { buildCorsOptions } from "./common/security/cors-config";
import { resolveAsaasWebhookToken } from "./modules/payments/asaas-webhook.config";

export async function createApiApplication(
  options: { logger?: boolean } = {}
): Promise<NestFastifyApplication> {
  const corsOptions = buildCorsOptions();
  resolveAsaasWebhookToken();
  const adapter = new FastifyAdapter({
    logger: options.logger ?? true,
    bodyLimit: 1024 * 1024
  });
  const nestOptions = options.logger === false ? { logger: false as const, rawBody: true } : { rawBody: true };
  const app = await NestFactory.create<NestFastifyApplication>(AppModule, adapter, nestOptions);

  app.setGlobalPrefix("api");
  app.enableCors(corsOptions);
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      forbidNonWhitelisted: true
    })
  );

  return app;
}
