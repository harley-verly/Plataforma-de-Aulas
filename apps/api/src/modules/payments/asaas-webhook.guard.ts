import { createHash, timingSafeEqual } from "node:crypto";

import {
  CanActivate,
  ExecutionContext,
  Injectable,
  ServiceUnavailableException,
  UnauthorizedException
} from "@nestjs/common";

import { resolveAsaasWebhookToken } from "./asaas-webhook.config";
import type { AuthenticatedRequest } from "../../common/security/security.types";

function digest(value: string) {
  return createHash("sha256").update(value, "utf8").digest();
}

@Injectable()
export class AsaasWebhookGuard implements CanActivate {
  canActivate(context: ExecutionContext) {
    const expectedToken = resolveAsaasWebhookToken();

    if (!expectedToken) {
      throw new ServiceUnavailableException("Webhook Asaas indisponivel por configuracao ausente.");
    }

    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const header = request.headers["asaas-access-token"];
    const providedToken = Array.isArray(header) ? null : header?.trim();

    if (!providedToken || !timingSafeEqual(digest(providedToken), digest(expectedToken))) {
      throw new UnauthorizedException("Webhook Asaas nao autenticado.");
    }

    return true;
  }
}
