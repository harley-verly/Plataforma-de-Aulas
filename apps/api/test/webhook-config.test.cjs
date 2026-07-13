const assert = require("node:assert/strict");
const { test } = require("node:test");

const { resolveAsaasWebhookToken } = require("../dist/modules/payments/asaas-webhook.config.js");

test("runtime endurecido falha no bootstrap sem ASAAS_WEBHOOK_TOKEN", () => {
  assert.throws(
    () =>
      resolveAsaasWebhookToken({
        NODE_ENV: "production",
        APP_STAGE: "staging",
        ASAAS_WEBHOOK_TOKEN: undefined
      }),
    /ASAAS_WEBHOOK_TOKEN/
  );
});

test("ASAAS_API_KEY nao e aceita como token de webhook", () => {
  assert.throws(
    () =>
      resolveAsaasWebhookToken({
        APP_STAGE: "production",
        ASAAS_API_KEY: "nao_reutilizar",
        ASAAS_WEBHOOK_TOKEN: "nao_reutilizar"
      }),
    /dedicada/
  );
});

test("token de webhook fora do limite oficial e rejeitado", () => {
  assert.throws(
    () =>
      resolveAsaasWebhookToken({
        APP_STAGE: "production",
        ASAAS_WEBHOOK_TOKEN: "curto"
      }),
    /32 a 255/
  );
});

test("ambiente local sem token permanece fechado no endpoint sem impedir bootstrap", () => {
  assert.equal(
    resolveAsaasWebhookToken({ APP_STAGE: "local", ASAAS_WEBHOOK_TOKEN: undefined }),
    null
  );
});
