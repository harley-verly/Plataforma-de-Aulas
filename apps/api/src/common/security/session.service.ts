import { randomBytes } from "node:crypto";

import { Injectable } from "@nestjs/common";

import { ROUTE_BY_ROLE } from "./auth.policy";
import type { PlatformIdentity, ServerSession } from "./security.types";

const SESSION_TTL_MS = 8 * 60 * 60 * 1000;

@Injectable()
export class SessionService {
  private readonly sessions = new Map<string, ServerSession>();

  create(identity: PlatformIdentity) {
    const token = randomBytes(32).toString("base64url");
    const session: ServerSession = {
      ...identity,
      token,
      nextRoute: ROUTE_BY_ROLE[identity.role],
      expiresAt: Date.now() + SESSION_TTL_MS
    };

    this.sessions.set(token, session);
    return session;
  }

  resolve(token: string) {
    const session = this.sessions.get(token);

    if (!session) {
      return null;
    }

    if (session.expiresAt <= Date.now()) {
      this.sessions.delete(token);
      return null;
    }

    return session;
  }
}
