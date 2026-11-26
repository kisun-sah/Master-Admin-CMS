import test from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import mongoose from 'mongoose';
import app from '../src/app.js';
import { connectDB } from '../src/config/db.js';

test('Phase 3 AI Writing Assistant API Security & Error Handling', async (t) => {
  await connectDB();
  t.after(async () => {
    await mongoose.connection.close();
    setTimeout(() => process.exit(0), 50);
  });

  await t.test('Rejects unauthenticated /api/v1/ai/status and /writing requests', async () => {
    const statusRes = await request(app).get('/api/v1/ai/status');
    assert.equal(statusRes.status, 401);

    const writeRes = await request(app)
      .post('/api/v1/ai/writing')
      .send({ action: 'improve', selectedText: 'Test text' });
    assert.equal(writeRes.status, 401);
  });

  await t.test('Authenticated admin gets AI status without exposing secrets and handles invalid actions cleanly', async () => {
    const loginRes = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'admin@mastercms.com', password: 'Admin@123456' });
    assert.equal(loginRes.status, 200);
    const cookie = loginRes.headers['set-cookie'];

    const statusRes = await request(app).get('/api/v1/ai/status').set('Cookie', cookie);
    assert.equal(statusRes.status, 200);
    assert.equal(statusRes.body.success, true);
    assert.ok(Array.isArray(statusRes.body.data.supportedModels));
    assert.equal(JSON.stringify(statusRes.body).includes('AIza'), false);

    const badAction = await request(app)
      .post('/api/v1/ai/writing')
      .set('Cookie', cookie)
      .send({ action: 'drop_database' });
    assert.equal(badAction.status, 400);
    assert.equal(badAction.body.error.code, 'INVALID_ACTION');

    const emptyText = await request(app)
      .post('/api/v1/ai/writing')
      .set('Cookie', cookie)
      .send({ action: 'improve', selectedText: '', fullHtml: '' });
    assert.equal(emptyText.status, 400);
    assert.equal(emptyText.body.error.code, 'CONTENT_REQUIRED');
  });
});
