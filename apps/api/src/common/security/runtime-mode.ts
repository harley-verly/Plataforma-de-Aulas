export type RuntimeEnvironment = Record<string, string | undefined>;

const EXPLICIT_NON_PRODUCTION_STAGES = new Set([
  "local",
  "development",
  "test",
  "staging",
  "preview",
  "sandbox"
]);

function normalized(value: string | undefined) {
  return value?.trim().toLowerCase() ?? "";
}

export function isProductionStage(environment: RuntimeEnvironment = process.env) {
  const appStage = normalized(environment.APP_STAGE);

  if (appStage) {
    return appStage === "production" || appStage === "prod";
  }

  return normalized(environment.NODE_ENV) === "production";
}

export function isSecurityStrictRuntime(environment: RuntimeEnvironment = process.env) {
  return isProductionStage(environment) || normalized(environment.NODE_ENV) === "production";
}

export function isDemoModeEnabled(environment: RuntimeEnvironment = process.env) {
  return (
    normalized(environment.DEMO_MODE) === "true" &&
    EXPLICIT_NON_PRODUCTION_STAGES.has(normalized(environment.APP_STAGE))
  );
}
