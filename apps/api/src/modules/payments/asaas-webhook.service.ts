import { createHash } from "node:crypto";

import { BadRequestException, Injectable, ServiceUnavailableException } from "@nestjs/common";
import { Prisma } from "@prisma/client";

import { DemoStoreService } from "../../common/demo-store.service";
import { isDemoModeEnabled } from "../../common/security/runtime-mode";
import type { AuthenticatedRequest } from "../../common/security/security.types";
import { PrismaService } from "../../prisma/prisma.service";

export interface AsaasWebhookPayload {
  id: string;
  event: string;
  payment?: Record<string, unknown>;
  payload?: Record<string, unknown>;
}

function sha256(value: string | Buffer) {
  return createHash("sha256").update(value).digest("hex");
}

@Injectable()
export class AsaasWebhookService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly demoStore: DemoStoreService
  ) {}

  async process(request: AuthenticatedRequest, body: AsaasWebhookPayload) {
    const rawBody = request.rawBody;

    if (!rawBody?.length) {
      throw new BadRequestException("Corpo bruto do webhook Asaas indisponivel.");
    }

    let rawPayload: Record<string, unknown>;

    try {
      const parsed = JSON.parse(rawBody.toString("utf8")) as unknown;

      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
        throw new Error("invalid object");
      }

      rawPayload = parsed as Record<string, unknown>;
    } catch {
      throw new BadRequestException("Corpo do webhook Asaas invalido.");
    }

    if (rawPayload.id !== body.id || rawPayload.event !== body.event) {
      throw new BadRequestException("Corpo bruto divergente do evento validado.");
    }

    const rawBodySha256 = sha256(rawBody);

    if (!process.env.DATABASE_URL) {
      if (!isDemoModeEnabled()) {
        throw new ServiceUnavailableException("Persistencia do webhook Asaas indisponivel.");
      }

      return this.demoStore.recordAsaasWebhook(body.id, rawPayload, rawBodySha256);
    }

    const recordId = `asaas_${sha256(body.id)}`;

    try {
      await this.prisma.webhookEvent.create({
        data: {
          id: recordId,
          provider: "ASAAS",
          eventName: body.event,
          externalId: body.id,
          payloadJson: rawPayload as Prisma.InputJsonValue,
          processedAt: new Date()
        }
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
        return { status: "duplicate" as const, eventId: body.id };
      }

      throw error;
    }

    return { status: "processed" as const, eventId: body.id };
  }
}
