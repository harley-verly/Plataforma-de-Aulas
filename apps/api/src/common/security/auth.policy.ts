import type { Capability, PlatformRole } from "./security.types";

const ADMIN_CAPABILITIES = [
  "admin:overview:read",
  "admin:approvals:read",
  "admin:approvals:approve"
] as const satisfies readonly Capability[];

const ROLE_AREA_CAPABILITIES = [
  "learning:content:read",
  "learning:progress:update",
  "studio:overview:read",
  "studio:courses:create",
  "affiliate:overview:read"
] as const satisfies readonly Capability[];

export const CAPABILITIES_BY_ROLE: Record<PlatformRole, readonly Capability[]> = {
  super_admin: ["session:self:read", ...ROLE_AREA_CAPABILITIES, ...ADMIN_CAPABILITIES],
  platform_admin: ["session:self:read", ...ROLE_AREA_CAPABILITIES, ...ADMIN_CAPABILITIES],
  producer: ["session:self:read", "studio:overview:read", "studio:courses:create"],
  affiliate: ["session:self:read", "affiliate:overview:read"],
  student: [
    "session:self:read",
    "learning:content:read",
    "learning:progress:update",
    "profiles:applications:submit"
  ],
  support: ["session:self:read"]
};

export const ROUTE_BY_ROLE: Record<PlatformRole, string> = {
  super_admin: "/admin",
  platform_admin: "/admin",
  producer: "/studio",
  affiliate: "/affiliate",
  student: "/learning",
  support: "/"
};

export function roleHasCapabilities(role: PlatformRole, required: readonly Capability[]) {
  const granted = CAPABILITIES_BY_ROLE[role];
  return required.every((capability) => granted.includes(capability));
}
