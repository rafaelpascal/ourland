require('reflect-metadata');
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { Module } = require('@nestjs/common');
const { NestFactory } = require('@nestjs/core');
const { getRepositoryToken } = require('@nestjs/typeorm');
const { RegistrationsController } = require('../dist/registrations.controller');
const { Registration } = require('../dist/registration.entity');
const { createValidationPipe } = require('../dist/validation');

const valid = {
  firstName: ' Chukwuemeka ', lastName: "O'Neil", nyscCertNo: 'SC/22A/0012345',
  votersCardNo: '90LS1234567890123', stateOfResidence: 'Lagos',
  email: ' CITIZEN@example.com ', whatsapp: '+234 801 234 5678',
};

async function serve(module) {
  const app = await NestFactory.create(module, { logger: false });
  app.setGlobalPrefix('api');
  app.useGlobalPipes(createValidationPipe());
  await app.listen(0, '127.0.0.1');
  const url = `${await app.getUrl()}/api/registrations`;
  return { app, post: (body) => fetch(url, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
  }) };
}

test('HTTP validation rejects invalid payloads and only saves valid normalized submissions', async (t) => {
  const records = [];
  class TestModule {}
  Module({
    controllers: [RegistrationsController],
    providers: [{ provide: getRepositoryToken(Registration), useValue: {
      create: (body) => body,
      save: async (record) => { records.push(record); return { ...record, createdAt: new Date() }; },
    } }],
  })(TestModule);
  const { app, post } = await serve(TestModule);
  t.after(() => app.close());

  for (const payload of [
    {}, { ...valid, firstName: '   ' }, { ...valid, lastName: '123' },
    { ...valid, email: 'bad-email' }, { ...valid, whatsapp: '12345' },
    { ...valid, stateOfResidence: 'Atlantis' }, { ...valid, nyscCertNo: 'x'.repeat(51) },
    { ...valid, votersCardNo: '<script>' }, { ...valid, email: 42 },
    { ...valid, firstName: null }, { ...valid, admin: true },
  ]) {
    const response = await post(payload);
    assert.equal(response.status, 400);
    const body = await response.json();
    assert.ok(Object.keys(body.errors).length > 0);
    assert.equal(records.length, 0);
  }

  for (const whatsapp of ['08012345678', '2348012345678', '+234 (801) 234-5678']) {
    const response = await post({ ...valid, whatsapp });
    assert.equal(response.status, 201);
    const body = await response.json();
    assert.match(body.referenceId, /^[0-9a-f-]{36}$/);
    assert.ok(body.createdAt);
    assert.equal(body.email, undefined);
    assert.equal(records.at(-1).firstName, 'Chukwuemeka');
    assert.equal(records.at(-1).email, 'citizen@example.com');
    assert.ok(!/[\s()-]/.test(records.at(-1).whatsapp));
  }
});

test('PostgreSQL persists the submitted fields and reference', {
  skip: process.env.RUN_DATABASE_TESTS !== '1',
}, async (t) => {
  const { AppModule } = require('../dist/app.module');
  const { DataSource } = require('typeorm');
  const { app, post } = await serve(AppModule);
  const repository = app.get(DataSource).getRepository(Registration);
  let savedId;
  t.after(async () => {
    try { if (savedId) await repository.delete(savedId); }
    finally { await app.close(); }
  });
  const before = await repository.count();
  assert.equal((await post({ ...valid, email: 'invalid' })).status, 400);
  assert.equal(await repository.count(), before);
  const response = await post({ ...valid, email: 'integration-test@example.com' });
  assert.equal(response.status, 201);
  const { referenceId } = await response.json();
  savedId = referenceId;
  const saved = await repository.findOneByOrFail({ id: referenceId });
  assert.equal(saved.firstName, 'Chukwuemeka');
  assert.equal(saved.lastName, valid.lastName);
  assert.equal(saved.email, 'integration-test@example.com');
  assert.equal(saved.nyscCertNo, valid.nyscCertNo);
  assert.equal(saved.votersCardNo, valid.votersCardNo);
  assert.equal(saved.stateOfResidence, 'Lagos');
  assert.equal(saved.whatsapp, '+2348012345678');
  assert.ok(saved.createdAt instanceof Date);
});
