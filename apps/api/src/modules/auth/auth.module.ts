import { Body, Controller, Get, Module, Post, Req } from "@nestjs/common";
import { IsEmail, IsString, MinLength } from "class-validator";

import { PublicRoute, RequireCapabilities } from "../../common/security/authorization.decorators";
import type { AuthenticatedRequest } from "../../common/security/security.types";
import { AuthService } from "./auth.service";

class RegisterDto {
  @IsString()
  @MinLength(3)
  fullName!: string;

  @IsEmail()
  email!: string;

  @IsString()
  @MinLength(6)
  password!: string;
}

class LoginDto {
  @IsEmail()
  email!: string;

  @IsString()
  @MinLength(6)
  password!: string;
}

@Controller("auth")
class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Post("register")
  @PublicRoute()
  register(@Body() body: RegisterDto) {
    return this.auth.register(body);
  }

  @Post("login")
  @PublicRoute()
  login(@Body() body: LoginDto) {
    return this.auth.login(body);
  }

  @Get("me")
  @RequireCapabilities("session:self:read")
  me(@Req() request: AuthenticatedRequest) {
    return this.auth.me(request.user!);
  }
}

@Module({
  controllers: [AuthController],
  providers: [AuthService]
})
export class AuthModule {}
