import type { NestFastifyApplication } from "@nestjs/platform-fastify";

import { isSecurityStrictRuntime, type RuntimeEnvironment } from "./runtime-mode";

type FastifyCorsOptions = Parameters<NestFastifyApplication["enableCors"]>[0];

function invalidCorsOrigin(value: string): never {
  throw new Error(`CORS_ORIGIN contem uma origem invalida: ${value}`);
}

export function parseCorsOrigins(value: string | undefined) {
  const origins = new Set<string>();

  for (const candidate of value?.split(",") ?? []) {
    const trimmed = candidate.trim();

    if (!trimmed) {
      continue;
    }

    if (trimmed === "*" || trimmed.toLowerCase() === "null") {
      invalidCorsOrigin(trimmed);
    }

    let parsed: URL;

    try {
      parsed = new URL(trimmed);
    } catch {
      invalidCorsOrigin(trimmed);
    }

    if (
      (parsed.protocol !== "http:" && parsed.protocol !== "https:") ||
      parsed.username ||
      parsed.password ||
      (parsed.pathname !== "/" && parsed.pathname !== "") ||
      parsed.search ||
      parsed.hash
    ) {
      invalidCorsOrigin(trimmed);
    }

    origins.add(parsed.origin);
  }

  return [...origins];
}

export function buildCorsOptions(environment: RuntimeEnvironment = process.env): FastifyCorsOptions {
  const origins = parseCorsOrigins(environment.CORS_ORIGIN);

  if (origins.length === 0 && isSecurityStrictRuntime(environment)) {
    throw new Error("CORS_ORIGIN e obrigatoria em runtime de producao.");
  }

  const allowedOrigins = new Set(origins);

  return {
    origin: (origin, callback) => callback(null, Boolean(origin && allowedOrigins.has(origin))),
    credentials: true
  };
}
