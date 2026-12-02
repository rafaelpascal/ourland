require('reflect-metadata');
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { mkdtemp, writeFile, rm } = require('node:fs/promises');
const { tmpdir } = require('node:os');
const { join } = require('node:path');
const { Module } = require('@nestjs/common');
const { NestFactory } = require('@nestjs/core');
const { DataSource } = require('typeorm');
const { configureFrontend } = require('../dist/frontend');
const { HealthController } = require('../dist/health.controller');

test('container serves React routes and assets while preserving API routes and health failures', async () => {
  const publicDirectory = await mkdtemp(join(tmpdir(), 'ourland-container-'));
  let app;
  let databaseAvailable = true;
  try {
    await writeFile(join(publicDirectory, 'index.html'), '<html><body>Ourland frontend</body></html>');
    await writeFile(join(publicDirectory, 'app.js'), 'console.log("Ourland");');
    class TestModule {}
    Module({
      controllers: [HealthController],
      providers: [{ provide: DataSource, useValue: {
        query: async () => { if (!databaseAvailable) throw new Error('Unavailable'); return [{ value: 1 }]; },
      } }],
    })(TestModule);
    app = await NestFactory.create(TestModule, { logger: false });
    configureFrontend(app, publicDirectory);
    app.setGlobalPrefix('api');
    await app.listen(0, '127.0.0.1');
    const base = await app.getUrl();
    for (const path of ['/', '/admin', '/form']) {
      const response = await fetch(base + path, { headers: { Accept: 'text/html' } });
      assert.equal(response.status, 200);
      assert.match(await response.text(), /Ourland frontend/);
    }
    const asset = await fetch(base + '/app.js');
    assert.equal(asset.status, 200);
    assert.match(await asset.text(), /console.log/);
    const health = await fetch(base + '/api/health');
    assert.equal(health.status, 200);
    assert.deepEqual(await health.json(), { status: 'ok' });
    for (const path of ['/api', '/api/missing', '/missing.js']) {
      const response = await fetch(base + path, { headers: { Accept: 'text/html' } });
      assert.equal(response.status, 404);
      assert.doesNotMatch(await response.text(), /Ourland frontend/);
    }
    databaseAvailable = false;
    assert.equal((await fetch(base + '/api/health')).status, 503);
  } finally {
    if (app) await app.close();
    await rm(publicDirectory, { recursive: true, force: true });
  }
});
