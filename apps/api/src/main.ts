import "reflect-metadata";

import { Logger } from "@nestjs/common";

import { createApiApplication } from "./app.factory";

async function bootstrap() {
  const logger = new Logger("Bootstrap");
  const app = await createApiApplication();

  const port = Number(process.env.API_PORT ?? 4000);
  await app.listen({ host: "0.0.0.0", port });
  logger.log(`API pronta em http://localhost:${port}/api`);
}

bootstrap().catch((error) => {
  const logger = new Logger("Bootstrap");
  logger.error("Falha ao iniciar a API", error instanceof Error ? error.stack : String(error));
  process.exit(1);
});
