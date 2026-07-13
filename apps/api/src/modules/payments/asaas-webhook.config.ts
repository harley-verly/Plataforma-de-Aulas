import { isSecurityStrictRuntime, type RuntimeEnvironment } from "../../common/security/runtime-mode";

export function resolveAsaasWebhookToken(environment: RuntimeEnvironment = process.env) {
  const token = environment.ASAAS_WEBHOOK_TOKEN?.trim() || null;

  if (!token && isSecurityStrictRuntime(environment)) {
    throw new Error("ASAAS_WEBHOOK_TOKEN e obrigatoria em runtime de producao.");
  }

  if (token && environment.ASAAS_API_KEY?.trim() === token) {
    throw new Error("ASAAS_WEBHOOK_TOKEN deve ser dedicada e diferente de ASAAS_API_KEY.");
  }

  if (token && (token.length < 32 || token.length > 255)) {
    throw new Error("ASAAS_WEBHOOK_TOKEN deve ter entre 32 a 255 caracteres.");
  }

  return token;
}
