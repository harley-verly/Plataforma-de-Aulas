import { Global, Module } from "@nestjs/common";
import { APP_GUARD } from "@nestjs/core";

import { DemoStoreService } from "./demo-store.service";
import { PrismaService } from "../prisma/prisma.service";
import { AuthorizationGuard } from "./security/authorization.guard";
import { SessionService } from "./security/session.service";

@Global()
@Module({
  providers: [
    DemoStoreService,
    PrismaService,
    SessionService,
    {
      provide: APP_GUARD,
      useClass: AuthorizationGuard
    }
  ],
  exports: [DemoStoreService, PrismaService, SessionService]
})
export class PlatformCommonModule {}
