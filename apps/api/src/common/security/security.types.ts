import type { FastifyRequest } from "fastify";

export type PlatformRole =
  | "super_admin"
  | "platform_admin"
  | "producer"
  | "affiliate"
  | "student"
  | "support";

export type Capability =
  | "session:self:read"
  | "learning:content:read"
  | "learning:progress:update"
  | "profiles:applications:submit"
  | "studio:overview:read"
  | "studio:courses:create"
  | "affiliate:overview:read"
  | "admin:overview:read"
  | "admin:approvals:read"
  | "admin:approvals:approve";

export interface PlatformIdentity {
  email: string;
  fullName: string;
  role: PlatformRole;
}

export interface ServerSession extends PlatformIdentity {
  token: string;
  nextRoute: string;
  expiresAt: number;
}

export type AuthenticatedRequest = FastifyRequest & {
  user?: PlatformIdentity;
  rawBody?: Buffer;
};
