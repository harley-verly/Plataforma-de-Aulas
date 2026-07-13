import { SetMetadata } from "@nestjs/common";

import type { Capability } from "./security.types";

export const PUBLIC_ROUTE_KEY = "platform:public-route";
export const REQUIRED_CAPABILITIES_KEY = "platform:required-capabilities";

export const PublicRoute = () => SetMetadata(PUBLIC_ROUTE_KEY, true);
export const RequireCapabilities = (...capabilities: Capability[]) =>
  SetMetadata(REQUIRED_CAPABILITIES_KEY, capabilities);
