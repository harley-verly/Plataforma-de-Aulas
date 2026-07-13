import { Body, Controller, HttpCode, Module, Post, Req, UseGuards } from "@nestjs/common";
import { IsNotEmpty, IsObject, IsOptional, IsString } from "class-validator";

import { PublicRoute } from "../../common/security/authorization.decorators";
import type { AuthenticatedRequest } from "../../common/security/security.types";
import { AsaasWebhookGuard } from "./asaas-webhook.guard";
import { AsaasWebhookService } from "./asaas-webhook.service";

class AsaasWebhookDto {
  @IsString()
  @IsNotEmpty()
  id!: string;

  @IsString()
  @IsNotEmpty()
  event!: string;

  @IsOptional()
  @IsString()
  dateCreated?: string;

  @IsOptional()
  @IsObject()
  payment?: Record<string, unknown>;

  @IsOptional()
  @IsObject()
  payload?: Record<string, unknown>;
}

@Controller("payments/webhooks")
class PaymentsController {
  constructor(private readonly asaasWebhook: AsaasWebhookService) {}

  @Post("asaas")
  @HttpCode(200)
  @PublicRoute()
  @UseGuards(AsaasWebhookGuard)
  asaas(@Req() request: AuthenticatedRequest, @Body() body: AsaasWebhookDto) {
    return this.asaasWebhook.process(request, body);
  }
}

@Module({
  controllers: [PaymentsController],
  providers: [AsaasWebhookGuard, AsaasWebhookService]
})
export class PaymentsModule {}
