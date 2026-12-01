require('reflect-metadata');
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { Module } = require('@nestjs/common');
const { NestFactory } = require('@nestjs/core');
const { getRepositoryToken } = require('@nestjs/typeorm');
const { promisify } = require('node:util');
const { randomBytes, scrypt: scryptCallback } = require('node:crypto');
const { AdminAuthController } = require('../dist/admin-auth.controller');
const { AdminFormsController } = require('../dist/admin-forms.controller');
const { AdminSessionGuard } = require('../dist/admin-auth');
const { AdminBootstrapService } = require('../dist/admin-bootstrap.service');
const { Admin } = require('../dist/admin.entity');
const { AdminSession } = require('../dist/admin-session.entity');
const { ContactMessage } = require('../dist/contact-message.entity');
const { Registration } = require('../dist/registration.entity');
const { createValidationPipe } = require('../dist/validation');

const scrypt = promisify(scryptCallback);

test('submission notes can be saved without a status field', async () => {
  const { UpdateSubmissionDto } = require('../dist/admin.dto');
  const result = await createValidationPipe().transform({ notes: 'Contacted applicant.' }, {
    type: 'body', metatype: UpdateSubmissionDto,
  });
  assert.equal(result.notes, 'Contacted applicant.');
  assert.equal(result.status, undefined);
});

test('bootstrap skips credentials once an admin exists', async () => {
  const originalEmail = process.env.BOOTSTRAP_ADMIN_EMAIL;
  const originalPassword = process.env.BOOTSTRAP_ADMIN_PASSWORD;
  process.env.BOOTSTRAP_ADMIN_EMAIL = 'admin@example.com';
  process.env.BOOTSTRAP_ADMIN_PASSWORD = 'short';
  try {
    const service = new AdminBootstrapService({
      exists: async () => true,
    });
    await assert.doesNotReject(() => service.onModuleInit());
  } finally {
    if (originalEmail === undefined) delete process.env.BOOTSTRAP_ADMIN_EMAIL;
    else process.env.BOOTSTRAP_ADMIN_EMAIL = originalEmail;
    if (originalPassword === undefined) delete process.env.BOOTSTRAP_ADMIN_PASSWORD;
    else process.env.BOOTSTRAP_ADMIN_PASSWORD = originalPassword;
  }
});

test('bootstrap reports the password length requirement when no admin exists', async () => {
  const originalEmail = process.env.BOOTSTRAP_ADMIN_EMAIL;
  const originalPassword = process.env.BOOTSTRAP_ADMIN_PASSWORD;
  process.env.BOOTSTRAP_ADMIN_EMAIL = 'admin@example.com';
  process.env.BOOTSTRAP_ADMIN_PASSWORD = 'short';
  try {
    const service = new AdminBootstrapService({
      exists: async () => false,
    });
    await assert.rejects(
      () => service.onModuleInit(),
      /BOOTSTRAP_ADMIN_PASSWORD must be between 12 and 128 characters/,
    );
  } finally {
    if (originalEmail === undefined) delete process.env.BOOTSTRAP_ADMIN_EMAIL;
    else process.env.BOOTSTRAP_ADMIN_EMAIL = originalEmail;
    if (originalPassword === undefined) delete process.env.BOOTSTRAP_ADMIN_PASSWORD;
    else process.env.BOOTSTRAP_ADMIN_PASSWORD = originalPassword;
  }
});

async function serve(module) {
  const app = await NestFactory.create(module, { logger: false });
  app.setGlobalPrefix('api');
  app.useGlobalPipes(createValidationPipe());
  await app.listen(0, '127.0.0.1');
  return { app, url: `${await app.getUrl()}/api/admin` };
}

test('admin login issues an HttpOnly session cookie and protected routes reject anonymous access', async (t) => {
  const passwordSalt = randomBytes(32).toString('hex');
  const passwordHash = (await scrypt('GoodPassword!123', passwordSalt, 64)).toString('hex');
  const admin = {
    id: '18b10da7-6e8f-427c-b60c-a7f28fb9202a',
    email: 'admin@example.com',
    passwordSalt,
    passwordHash,
    isActive: true,
  };
  let savedSession;

  class TestModule {}
  Module({
    controllers: [AdminAuthController, AdminFormsController],
    providers: [
      {
        provide: getRepositoryToken(Admin),
        useValue: {
          findOneBy: async (where) => where.isActive === true && where.email === admin.email
            ? admin
            : where.id === admin.id && where.isActive === true ? admin : null,
        },
      },
      {
        provide: getRepositoryToken(AdminSession),
        useValue: {
          create: (record) => record,
          save: async (record) => { savedSession = record; return record; },
          findOne: async ({ where }) => savedSession?.tokenHash === where.tokenHash ? savedSession : null,
          delete: async () => { savedSession = undefined; return { affected: 1 }; },
        },
      },
      { provide: getRepositoryToken(Registration), useValue: {
        createQueryBuilder: () => {
          const query = {
            orderBy: () => query,
            skip: () => query,
            take: () => query,
            getManyAndCount: async () => [[{ id: 'submitted-form', firstName: 'Ada', lastName: 'Okafor', email: 'ada@example.com' }], 1],
          };
          return query;
        },
      } },
      { provide: getRepositoryToken(ContactMessage), useValue: {} },
      AdminSessionGuard,
    ],
  })(TestModule);
  const { app, url } = await serve(TestModule);
  t.after(() => app.close());

  const anonymous = await fetch(`${url}/forms?type=registrations`);
  assert.equal(anonymous.status, 401);

  const invalid = await fetch(`${url}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: admin.email, password: 'wrong-password' }),
  });
  assert.equal(invalid.status, 401);

  const login = await fetch(`${url}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: ' ADMIN@example.com ', password: 'GoodPassword!123' }),
  });
  assert.equal(login.status, 200);
  assert.deepEqual(await login.json(), { id: admin.id, email: admin.email });
  const cookie = login.headers.get('set-cookie');
  assert.match(cookie, /HttpOnly/i);
  assert.match(cookie, /SameSite=Strict/i);
  assert.doesNotMatch(cookie, /GoodPassword/);

  const me = await fetch(`${url}/auth/me`, { headers: { Cookie: cookie.split(';')[0] } });
  assert.equal(me.status, 200);
  assert.deepEqual(await me.json(), { id: admin.id, email: admin.email });

  const headers = { Cookie: cookie.split(';')[0] };
  const forms = await fetch(`${url}/forms?type=registrations`, { headers });
  assert.equal(forms.status, 200);
  const submissions = await forms.json();
  assert.equal(submissions.total, 1);
  assert.equal(submissions.items[0].firstName, 'Ada');

  const logout = await fetch(`${url}/auth/logout`, { method: 'POST', headers });
  assert.equal(logout.status, 200);
  const afterLogout = await fetch(`${url}/forms?type=registrations`, { headers });
  assert.equal(afterLogout.status, 401);
});

test('browser admin client uses the development proxy and confirms the session before listing forms', async () => {
  const { readFileSync } = require('node:fs');
  const { join } = require('node:path');
  const ts = require('typescript');
  const source = readFileSync(join(__dirname, '../../src/lib/admin-api.ts'), 'utf8');
  const compiled = ts.transpileModule(source.replaceAll('import.meta.env', 'env'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  const calls = [];
  const user = { id: 'admin-id', email: 'admin@example.com' };
  const mockFetch = async (url, options) => {
    calls.push(url);
    assert.equal(options.credentials, 'include');
    assert.ok(url.startsWith('/api/admin/'), 'Development requests must stay on the frontend host');
    if (options.method === 'PATCH') {
      assert.deepEqual(JSON.parse(options.body), { notes: 'Internal note' });
    }
    const payload = url.includes('/forms?') ? { items: [{ id: 'form-id' }], total: 1 } : user;
    return { ok: true, json: async () => payload };
  };
  const exports = {};
  new Function('exports', 'env', 'fetch', compiled)(exports, {
    DEV: true, VITE_API_URL: 'http://127.0.0.1:3000',
  }, mockFetch);
  assert.deepEqual(await exports.adminApi.login(user.email, 'test-password'), user);
  assert.deepEqual(calls, ['/api/admin/auth/login', '/api/admin/auth/me']);
  const forms = await exports.adminApi.submissions('registrations', '', 1);
  assert.equal(forms.total, 1);
  assert.equal(forms.items[0].id, 'form-id');
  await exports.adminApi.updateSubmission('registrations', { id: 'form-id', notes: 'Internal note' });
  assert.equal(exports.adminApi.exportUrl('registrations'), '/api/admin/forms/export/csv?type=registrations');
});
