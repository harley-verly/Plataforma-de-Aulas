const assert = require("node:assert/strict");
const { test } = require("node:test");

const { buildCorsOptions } = require("../dist/common/security/cors-config.js");

test("producao falha fechada quando CORS_ORIGIN esta ausente", () => {
  assert.throws(
    () => buildCorsOptions({ APP_STAGE: "production", CORS_ORIGIN: undefined }),
    /CORS_ORIGIN/
  );
});

test("container otimizado de staging tambem falha fechado sem CORS_ORIGIN", () => {
  assert.throws(
    () =>
      buildCorsOptions({
        NODE_ENV: "production",
        APP_STAGE: "staging",
        CORS_ORIGIN: undefined
      }),
    /CORS_ORIGIN/
  );
});

function resolveOrigin(originOption, origin) {
  return new Promise((resolve, reject) => {
    originOption(origin, (error, allowed) => {
      if (error) {
        reject(error);
        return;
      }

      resolve(allowed);
    });
  });
}

test("allowlist aceita somente origens exatas declaradas em CORS_ORIGIN", async () => {
  const options = buildCorsOptions({
    APP_STAGE: "production",
    CORS_ORIGIN: "https://app.example, https://admin.example"
  });

  assert.equal(typeof options.origin, "function");
  assert.equal(await resolveOrigin(options.origin, "https://app.example"), true);
  assert.equal(await resolveOrigin(options.origin, "https://admin.example"), true);
  assert.equal(await resolveOrigin(options.origin, "https://evil.example"), false);
  assert.equal(options.credentials, true);
});
