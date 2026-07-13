require("reflect-metadata");

const assert = require("node:assert/strict");
const { afterEach, test } = require("node:test");
const { createApiApplication } = require("../dist/app.factory.js");

const ENV_KEYS = [
  "APP_STAGE",
  "CORS_ORIGIN",
  "DATABASE_URL",
  "DEMO_MODE",
  "NODE_ENV",
  "ASAAS_WEBHOOK_TOKEN"
];
const originalEnv = new Map(ENV_KEYS.map((key) => [key, process.env[key]]));

function setEnv(values) {
  for (const key of ENV_KEYS) {
    if (Object.prototype.hasOwnProperty.call(values, key) && values[key] !== undefined) {
      process.env[key] = values[key];
    } else {
      delete process.env[key];
    }
  }
}

afterEach(() => {
  for (const [key, value] of originalEnv) {
    if (value === undefined) {
      delete process.env[key];
    } else {
      process.env[key] = value;
    }
  }
});

async function createExistingApi() {
  const app = await createApiApplication({ logger: false });
  await app.init();
  return app;
}

async function inject(app, options) {
  return app.getHttpAdapter().getInstance().inject(options);
}

async function withApi(env, callback) {
  setEnv(env);
  const app = await createExistingApi();

  try {
    return await callback(app);
  } finally {
    await app.close();
  }
}

test("nega acesso anonimo a rota administrativa", async () => {
  await withApi(
    { APP_STAGE: "local", DEMO_MODE: "true", CORS_ORIGIN: "http://localhost:3000" },
    async (app) => {
      const response = await inject(app, { method: "GET", url: "/api/admin/overview" });
      assert.equal(response.statusCode, 401);
    }
  );
});

test("nega leitura e mutacao anonimas nas aprovacoes administrativas", async () => {
  await withApi(
    { APP_STAGE: "local", DEMO_MODE: "true", CORS_ORIGIN: "http://localhost:3000" },
    async (app) => {
      const list = await inject(app, { method: "GET", url: "/api/admin/approvals" });
      const approve = await inject(app, {
        method: "POST",
        url: "/api/admin/approvals/approval-producer-001/approve",
        payload: { notes: "tentativa anonima" }
      });

      assert.equal(list.statusCode, 401);
      assert.equal(approve.statusCode, 401);
    }
  );
});

test("/auth/me exige uma sessao emitida pelo servidor", async () => {
  await withApi(
    { APP_STAGE: "local", DEMO_MODE: "true", CORS_ORIGIN: "http://localhost:3000" },
    async (app) => {
      const response = await inject(app, { method: "GET", url: "/api/auth/me" });
      assert.equal(response.statusCode, 401);
    }
  );
});

test("nega papel sem capability administrativa", async () => {
  await withApi(
    { APP_STAGE: "local", DEMO_MODE: "true", CORS_ORIGIN: "http://localhost:3000" },
    async (app) => {
      const login = await inject(app, {
        method: "POST",
        url: "/api/auth/login",
        payload: { email: "aluno@plataforma.local", password: "premium123" }
      });
      assert.equal(login.statusCode, 201);
      const token = login.json().session.token;

      const response = await inject(app, {
        method: "GET",
        url: "/api/admin/overview",
        headers: { authorization: `Bearer ${token}` }
      });
      const mutation = await inject(app, {
        method: "POST",
        url: "/api/admin/approvals/approval-producer-001/approve",
        headers: { authorization: `Bearer ${token}` },
        payload: { notes: "tentativa sem capability" }
      });
      assert.equal(response.statusCode, 403);
      assert.equal(mutation.statusCode, 403);
    }
  );
});

test("nega acesso anonimo as jornadas privadas de learning, studio e affiliate", async () => {
  await withApi(
    { APP_STAGE: "local", DEMO_MODE: "true", CORS_ORIGIN: "http://localhost:3000" },
    async (app) => {
      const learning = await inject(app, { method: "GET", url: "/api/learning/overview" });
      const progress = await inject(app, {
        method: "POST",
        url: "/api/learning/progress",
        payload: { lessonId: "lesson-1", watchedPct: 50 }
      });
      const studio = await inject(app, { method: "GET", url: "/api/studio/overview" });
      const course = await inject(app, {
        method: "POST",
        url: "/api/studio/courses",
        payload: {
          title: "Curso sem sessao",
          summary: "Resumo suficientemente longo para validacao."
        }
      });
      const affiliate = await inject(app, { method: "GET", url: "/api/affiliate/overview" });
      const producerApplication = await inject(app, {
        method: "POST",
        url: "/api/studio/producers/apply",
        payload: {
          fullName: "Produtor Anonimo",
          email: "produtor.anonimo@example.com",
          portfolioUrl: "https://example.com/portfolio"
        }
      });
      const affiliateApplication = await inject(app, {
        method: "POST",
        url: "/api/affiliate/apply",
        payload: {
          fullName: "Afiliado Anonimo",
          email: "afiliado.anonimo@example.com",
          channelUrl: "https://example.com/canal"
        }
      });

      assert.equal(learning.statusCode, 401);
      assert.equal(progress.statusCode, 401);
      assert.equal(studio.statusCode, 401);
      assert.equal(course.statusCode, 401);
      assert.equal(affiliate.statusCode, 401);
      assert.equal(producerApplication.statusCode, 401);
      assert.equal(affiliateApplication.statusCode, 401);
    }
  );
});

test("nega ao aluno capability de criacao de curso no studio", async () => {
  await withApi(
    { APP_STAGE: "local", DEMO_MODE: "true", CORS_ORIGIN: "http://localhost:3000" },
    async (app) => {
      const login = await inject(app, {
        method: "POST",
        url: "/api/auth/login",
        payload: { email: "aluno@plataforma.local", password: "premium123" }
      });
      const response = await inject(app, {
        method: "POST",
        url: "/api/studio/courses",
        headers: { authorization: `Bearer ${login.json().session.token}` },
        payload: {
          title: "Curso indevido",
          summary: "Resumo suficientemente longo para validacao."
        }
      });

      assert.equal(response.statusCode, 403);
    }
  );
});

test("preserva jornadas privadas para os papeis com capability", async () => {
  await withApi(
    { APP_STAGE: "local", DEMO_MODE: "true", CORS_ORIGIN: "http://localhost:3000" },
    async (app) => {
      async function login(email) {
        const response = await inject(app, {
          method: "POST",
          url: "/api/auth/login",
          payload: { email, password: "premium123" }
        });
        assert.equal(response.statusCode, 201);
        return response.json().session.token;
      }

      const studentToken = await login("aluno@plataforma.local");
      const learning = await inject(app, {
        method: "GET",
        url: "/api/learning/overview",
        headers: { authorization: `Bearer ${studentToken}` }
      });
      const progress = await inject(app, {
        method: "POST",
        url: "/api/learning/progress",
        headers: { authorization: `Bearer ${studentToken}` },
        payload: { lessonId: "lesson-1", watchedPct: 75 }
      });
      const producerApplication = await inject(app, {
        method: "POST",
        url: "/api/studio/producers/apply",
        headers: { authorization: `Bearer ${studentToken}` },
        payload: {
          fullName: "Aluno Produtor",
          email: "aluno.produtor@example.com",
          portfolioUrl: "https://example.com/portfolio"
        }
      });
      const affiliateApplication = await inject(app, {
        method: "POST",
        url: "/api/affiliate/apply",
        headers: { authorization: `Bearer ${studentToken}` },
        payload: {
          fullName: "Aluno Afiliado",
          email: "aluno.afiliado@example.com",
          channelUrl: "https://example.com/canal"
        }
      });

      const producerToken = await login("produtor@plataforma.local");
      const studio = await inject(app, {
        method: "GET",
        url: "/api/studio/overview",
        headers: { authorization: `Bearer ${producerToken}` }
      });
      const course = await inject(app, {
        method: "POST",
        url: "/api/studio/courses",
        headers: { authorization: `Bearer ${producerToken}` },
        payload: {
          title: "Curso autorizado",
          summary: "Resumo suficientemente longo para validacao."
        }
      });

      const affiliateToken = await login("afiliado@plataforma.local");
      const affiliate = await inject(app, {
        method: "GET",
        url: "/api/affiliate/overview",
        headers: { authorization: `Bearer ${affiliateToken}` }
      });

      assert.equal(learning.statusCode, 200);
      assert.equal(progress.statusCode, 201);
      assert.equal(producerApplication.statusCode, 201);
      assert.equal(affiliateApplication.statusCode, 201);
      assert.equal(studio.statusCode, 200);
      assert.equal(course.statusCode, 201);
      assert.equal(affiliate.statusCode, 200);
    }
  );
});

test("rejeita token demo forjado que nao foi emitido pelo servidor", async () => {
  await withApi(
    { APP_STAGE: "local", DEMO_MODE: "true", CORS_ORIGIN: "http://localhost:3000" },
    async (app) => {
      const response = await inject(app, {
        method: "GET",
        url: "/api/admin/overview",
        headers: { authorization: "Bearer demo.platform_admin.123456789" }
      });
      assert.equal(response.statusCode, 401);
    }
  );
});

test("/auth/me devolve o usuario da propria sessao", async () => {
  await withApi(
    { APP_STAGE: "local", DEMO_MODE: "true", CORS_ORIGIN: "http://localhost:3000" },
    async (app) => {
      const login = await inject(app, {
        method: "POST",
        url: "/api/auth/login",
        payload: { email: "aluno@plataforma.local", password: "premium123" }
      });
      assert.equal(login.statusCode, 201);

      const response = await inject(app, {
        method: "GET",
        url: "/api/auth/me",
        headers: { authorization: `Bearer ${login.json().session.token}` }
      });
      assert.equal(response.statusCode, 200);
      assert.equal(response.json().email, "aluno@plataforma.local");
      assert.equal(response.json().role, "student");
    }
  );
});

test("permite capability administrativa a sessao platform_admin valida", async () => {
  await withApi(
    { APP_STAGE: "local", DEMO_MODE: "true", CORS_ORIGIN: "http://localhost:3000" },
    async (app) => {
      const login = await inject(app, {
        method: "POST",
        url: "/api/auth/login",
        payload: { email: "admin@plataforma.local", password: "premium123" }
      });
      assert.equal(login.statusCode, 201);

      const response = await inject(app, {
        method: "GET",
        url: "/api/admin/overview",
        headers: { authorization: `Bearer ${login.json().session.token}` }
      });
      assert.equal(response.statusCode, 200);
    }
  );
});

test("bloqueia credenciais demo quando a flag explicita esta ausente", async () => {
  await withApi(
    { APP_STAGE: "local", CORS_ORIGIN: "http://localhost:3000" },
    async (app) => {
      const response = await inject(app, {
        method: "POST",
        url: "/api/auth/login",
        payload: { email: "admin@plataforma.local", password: "premium123" }
      });
      assert.equal(response.statusCode, 503);
    }
  );
});

test("bloqueia bypass de credencial demo em producao mesmo com flag habilitada", async () => {
  await withApi(
    {
      APP_STAGE: "production",
      DEMO_MODE: "true",
      CORS_ORIGIN: "https://aulas.example",
      ASAAS_WEBHOOK_TOKEN: "asaas_test_token_123456789012345678901234"
    },
    async (app) => {
      const response = await inject(app, {
        method: "POST",
        url: "/api/auth/login",
        payload: { email: "admin@plataforma.local", password: "premium123" }
      });
      assert.equal(response.statusCode, 503);
    }
  );
});

test("bloqueia demo quando APP_STAGE nao declara um modo nao produtivo conhecido", async () => {
  await withApi(
    {
      APP_STAGE: "prodution",
      DEMO_MODE: "true",
      CORS_ORIGIN: "http://localhost:3000"
    },
    async (app) => {
      const response = await inject(app, {
        method: "POST",
        url: "/api/auth/login",
        payload: { email: "admin@plataforma.local", password: "premium123" }
      });
      assert.equal(response.statusCode, 503);
    }
  );
});

test("nao reflete origem CORS fora da allowlist", async () => {
  await withApi(
    { APP_STAGE: "local", DEMO_MODE: "true", CORS_ORIGIN: "https://app.example" },
    async (app) => {
      const response = await inject(app, {
        method: "GET",
        url: "/api/catalog/home",
        headers: { origin: "https://evil.example" }
      });
      assert.equal(response.headers["access-control-allow-origin"], undefined);
      assert.equal(response.headers["access-control-allow-credentials"], undefined);
    }
  );
});

test("preflight CORS permitido devolve a origem exata e credenciais", async () => {
  await withApi(
    { APP_STAGE: "local", DEMO_MODE: "true", CORS_ORIGIN: "https://app.example" },
    async (app) => {
      const response = await inject(app, {
        method: "OPTIONS",
        url: "/api/auth/login",
        headers: {
          origin: "https://app.example",
          "access-control-request-method": "POST",
          "access-control-request-headers": "content-type"
        }
      });

      assert.equal(response.statusCode, 204);
      assert.equal(response.headers["access-control-allow-origin"], "https://app.example");
      assert.equal(response.headers["access-control-allow-credentials"], "true");
    }
  );
});

test("rejeita webhook Asaas com token invalido antes de validar o payload", async () => {
  const expectedToken = "asaas_test_token_123456789012345678901234";

  await withApi(
    {
      APP_STAGE: "local",
      DEMO_MODE: "true",
      CORS_ORIGIN: "http://localhost:3000",
      ASAAS_WEBHOOK_TOKEN: expectedToken
    },
    async (app) => {
      const response = await inject(app, {
        method: "POST",
        url: "/api/payments/webhooks/asaas",
        headers: { "asaas-access-token": "invalid" },
        payload: { event: "PAYMENT_RECEIVED", payment: "pay_1", payload: { id: "evt_invalid" } }
      });
      assert.equal(response.statusCode, 401);
    }
  );
});

test("falha fechada quando o token de webhook Asaas nao esta configurado", async () => {
  await withApi(
    { APP_STAGE: "local", DEMO_MODE: "true", CORS_ORIGIN: "http://localhost:3000" },
    async (app) => {
      const response = await inject(app, {
        method: "POST",
        url: "/api/payments/webhooks/asaas",
        payload: { event: "PAYMENT_RECEIVED", payment: "pay_1", payload: { id: "evt_missing" } }
      });
      assert.equal(response.statusCode, 503);
    }
  );
});

test("processa o mesmo id de evento Asaas uma unica vez", async () => {
  const expectedToken = "asaas_test_token_123456789012345678901234";
  const payload = {
    id: "evt_duplicate_001",
    event: "PAYMENT_RECEIVED",
    dateCreated: "2026-07-13 16:10:00",
    payment: { id: "pay_001", status: "RECEIVED", value: 100 }
  };

  await withApi(
    {
      APP_STAGE: "local",
      DEMO_MODE: "true",
      CORS_ORIGIN: "http://localhost:3000",
      ASAAS_WEBHOOK_TOKEN: expectedToken
    },
    async (app) => {
      const first = await inject(app, {
        method: "POST",
        url: "/api/payments/webhooks/asaas",
        headers: { "asaas-access-token": expectedToken, "content-type": "application/json" },
        payload
      });
      const repeated = await inject(app, {
        method: "POST",
        url: "/api/payments/webhooks/asaas",
        headers: { "asaas-access-token": expectedToken, "content-type": "application/json" },
        payload
      });

      assert.equal(first.statusCode, 200);
      assert.equal(first.json().status, "processed");
      assert.equal(repeated.statusCode, 200);
      assert.equal(repeated.json().status, "duplicate");
    }
  );
});

test("mantem health, catalogo e checkout publicos", async () => {
  await withApi(
    { APP_STAGE: "local", DEMO_MODE: "true", CORS_ORIGIN: "http://localhost:3000" },
    async (app) => {
      const health = await inject(app, { method: "GET", url: "/api/health" });
      const catalog = await inject(app, { method: "GET", url: "/api/catalog/home" });
      const offer = await inject(app, {
        method: "GET",
        url: "/api/checkout/offers/offer-premium-once"
      });
      const checkout = await inject(app, {
        method: "POST",
        url: "/api/checkout/sessions",
        payload: {
          offerId: "offer-premium-once",
          buyerName: "Cliente Teste",
          buyerEmail: "cliente@example.com"
        }
      });

      assert.equal(health.statusCode, 200);
      assert.equal(catalog.statusCode, 200);
      assert.equal(offer.statusCode, 200);
      assert.equal(checkout.statusCode, 201);
    }
  );
});
