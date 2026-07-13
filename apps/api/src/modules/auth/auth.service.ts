import { Injectable } from "@nestjs/common";

import { DemoStoreService } from "../../common/demo-store.service";
import { ROUTE_BY_ROLE } from "../../common/security/auth.policy";
import { SessionService } from "../../common/security/session.service";
import type { PlatformIdentity } from "../../common/security/security.types";

@Injectable()
export class AuthService {
  constructor(
    private readonly demoStore: DemoStoreService,
    private readonly sessions: SessionService
  ) {}

  register(input: { fullName: string; email: string; password: string }) {
    return this.demoStore.register(input);
  }

  login(input: { email: string; password: string }) {
    const identity = this.demoStore.authenticate(input);
    const session = this.sessions.create(identity);

    return {
      message: "Login realizado com sucesso.",
      session: {
        token: session.token,
        email: session.email,
        fullName: session.fullName,
        role: session.role,
        nextRoute: session.nextRoute
      }
    };
  }

  me(identity: PlatformIdentity) {
    return {
      ...identity,
      route: ROUTE_BY_ROLE[identity.role]
    };
  }
}
