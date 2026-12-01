require('reflect-metadata');
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { Module } = require('@nestjs/common');
const { NestFactory } = require('@nestjs/core');
const { getRepositoryToken } = require('@nestjs/typeorm');
const { AppModule } = require('../dist/app.module');
const { ContactMessagesController } = require('../dist/contact-messages.controller');
const { ContactMessage } = require('../dist/contact-message.entity');
const { createValidationPipe } = require('../dist/validation');

const valid = {
  fname: ' Chukwuemeka ', lname: "O'Neil", email: ' CITIZEN@example.com ',
  phone: '+234 (801) 234-5678', subject: 'General Enquiry',
  message: ' Please contact me about joining. ',
};

async function serve(module) {
  const app = await NestFactory.create(module, { logger: false });
  app.setGlobalPrefix('api');
  app.useGlobalPipes(createValidationPipe());
  await app.listen(0, '127.0.0.1');
  const url = `${await app.getUrl()}/api/contact-messages`;
  return {
    app,
    post: (body) => fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    }),
  };
}

test('HTTP validation rejects invalid messages and saves normalized valid submissions', async (t) => {
  const records = [];
  class TestModule {}
  Module({
    controllers: [ContactMessagesController],
    providers: [{
      provide: getRepositoryToken(ContactMessage),
      useValue: {
        create: (body) => body,
        save: async (record) => {
          records.push(record);
          return { ...record, createdAt: new Date() };
        },
      },
    }],
  })(TestModule);
  const { app, post } = await serve(TestModule);
  t.after(() => app.close());

  for (const payload of [
    {}, { ...valid, fname: '   ' }, { ...valid, lname: '123' },
    { ...valid, email: 'bad-email' }, { ...valid, phone: 'call me' },
    { ...valid, subject: 'Other' }, { ...valid, message: '   ' },
    { ...valid, message: 'x'.repeat(5001) }, { ...valid, admin: true },
  ]) {
    const response = await post(payload);
    assert.equal(response.status, 400);
    const body = await response.json();
    assert.ok(Object.keys(body.errors).length > 0);
    assert.equal(records.length, 0);
  }

  const withoutPhone = { ...valid };
  delete withoutPhone.phone;
  const response = await post(withoutPhone);
  assert.equal(response.status, 201);
  const body = await response.json();
  assert.match(body.referenceId, /^[0-9a-f-]{36}$/);
  assert.ok(body.createdAt);
  assert.equal(body.email, undefined);
  assert.equal(records.at(-1).fname, 'Chukwuemeka');
  assert.equal(records.at(-1).lname, "O'Neil");
  assert.equal(records.at(-1).email, 'citizen@example.com');
  assert.equal(records.at(-1).message, 'Please contact me about joining.');
});

test('PostgreSQL persists a contact message and its reference', {
  skip: process.env.RUN_DATABASE_TESTS !== '1',
}, async (t) => {
  const { DataSource } = require('typeorm');
  const { app, post } = await serve(AppModule);
  const repository = app.get(DataSource).getRepository(ContactMessage);
  let savedId;
  t.after(async () => {
    try { if (savedId) await repository.delete(savedId); }
    finally { await app.close(); }
  });

  const response = await post({ ...valid, email: 'contact-test@example.com' });
  assert.equal(response.status, 201);
  const { referenceId } = await response.json();
  savedId = referenceId;
  const saved = await repository.findOneByOrFail({ id: referenceId });
  assert.equal(saved.fname, 'Chukwuemeka');
  assert.equal(saved.lname, "O'Neil");
  assert.equal(saved.email, 'contact-test@example.com');
  assert.equal(saved.phone, '+234 (801) 234-5678');
  assert.equal(saved.subject, valid.subject);
  assert.equal(saved.message, 'Please contact me about joining.');
  assert.ok(saved.createdAt instanceof Date);
});
