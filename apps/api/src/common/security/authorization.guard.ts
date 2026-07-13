import { CanActivate, ExecutionContext, ForbiddenException, Injectable, UnauthorizedException } from "@nestjs/common";
import { Reflector } from "@nestjs/core";

import { roleHasCapabilities } from "./auth.policy";
import { PUBLIC_ROUTE_KEY, REQUIRED_CAPABILITIES_KEY } from "./authorization.decorators";
import { SessionService } from "./session.service";
import type { AuthenticatedRequest, Capability } from "./security.types";

@Injectable()
export class AuthorizationGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly sessions: SessionService
  ) {}

  canActivate(context: ExecutionContext) {
    const requiredCapabilities = this.reflector.getAllAndOverride<readonly Capability[]>(
      REQUIRED_CAPABILITIES_KEY,
      [context.getHandler(), context.getClass()]
    );

    if (!requiredCapabilities) {
      const isPublic = this.reflector.getAllAndOverride<boolean>(PUBLIC_ROUTE_KEY, [
        context.getHandler(),
        context.getClass()
      ]);

      if (isPublic) {
        return true;
      }

      throw new ForbiddenException("Rota sem politica de acesso declarada.");
    }

    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const authorization = request.headers.authorization;

    if (!authorization?.toLowerCase().startsWith("bearer ")) {
      throw new UnauthorizedException("Sessao obrigatoria.");
    }

    const token = authorization.slice(7).trim();
    const session = token ? this.sessions.resolve(token) : null;

    if (!session) {
      throw new UnauthorizedException("Sessao invalida ou expirada.");
    }

    request.user = {
      email: session.email,
      fullName: session.fullName,
      role: session.role
    };

    if (!roleHasCapabilities(session.role, requiredCapabilities)) {
      throw new ForbiddenException("Capability insuficiente.");
    }

    return true;
  }
}
