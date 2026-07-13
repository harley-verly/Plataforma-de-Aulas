require("reflect-metadata");

const assert = require("node:assert/strict");
const { test } = require("node:test");
const { Prisma } = require("@prisma/client");

const {
  AsaasWebhookService
} = require("../dist/modules/payments/asaas-webhook.service.js");

test("idempotencia do Asaas usa chave atomica persistida no banco", async () => {
  const originalDatabaseUrl = process.env.DATABASE_URL;
  const createCalls = [];
  let attempts = 0;
  const prisma = {
    webhookEvent: {
      create: async (input) => {
        createCalls.push(input);
        attempts += 1;

        if (attempts > 1) {
          throw new Prisma.PrismaClientKnownRequestError("duplicate", {
            code: "P2002",
            clientVersion: "test"
          });
        }
      }
    }
  };
  const demoStore = {
    recordAsaasWebhook: () => {
      throw new Error("fallback demo nao deveria ser usado");
    }
  };
  const service = new AsaasWebhookService(prisma, demoStore);
  const payload = {
    id: "evt_database_duplicate_001",
    event: "PAYMENT_RECEIVED",
    payment: { id: "pay_database_001" }
  };
  const request = { rawBody: Buffer.from(JSON.stringify(payload), "utf8") };

  process.env.DATABASE_URL = "postgresql://test-only";

  try {
    const first = await service.process(request, payload);
    const repeated = await service.process(request, payload);

    assert.deepEqual(first, { status: "processed", eventId: payload.id });
    assert.deepEqual(repeated, { status: "duplicate", eventId: payload.id });
    assert.equal(createCalls.length, 2);
    assert.match(createCalls[0].data.id, /^asaas_[a-f0-9]{64}$/);
    assert.equal(createCalls[0].data.provider, "ASAAS");
    assert.equal(createCalls[0].data.externalId, payload.id);
  } finally {
    if (originalDatabaseUrl === undefined) {
      delete process.env.DATABASE_URL;
    } else {
      process.env.DATABASE_URL = originalDatabaseUrl;
    }
  }
});
