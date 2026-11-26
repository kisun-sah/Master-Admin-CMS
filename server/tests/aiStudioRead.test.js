import test from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import mongoose from 'mongoose';
import app from '../src/app.js';
import { connectDB } from '../src/config/db.js';
import { User } from '../src/models/User.js';

test('Phase 4 CRM AI Studio Read-Only Intelligence, RBAC & Settings Suite', async (t) => {
  await connectDB();
  t.after(async () => {
    await mongoose.connection.close();
    setTimeout(() => process.exit(0), 50);
  });

  await t.test('Blocks unauthenticated requests to all AI Studio endpoints', async () => {
    for (const ep of ['/api/v1/ai/dashboard', '/api/v1/ai/intelligence/overview', '/api/v1/ai/activity', '/api/v1/ai/settings']) {
      const res = await request(app).get(ep);
      assert.equal(res.status, 401, `${ep} should require auth`);
    }
  });

  await t.test('Superadmin retrieves real CRM dashboard & overview counts and updates AI Settings safely', async () => {
    const loginRes = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'admin@mastercms.com', password: 'Admin@123456' });
    assert.equal(loginRes.status, 200);
    const cookie = loginRes.headers['set-cookie'];

    const dashRes = await request(app).get('/api/v1/ai/dashboard').set('Cookie', cookie);
    assert.equal(dashRes.status, 200);
    assert.equal(dashRes.body.success, true);
    assert.ok(dashRes.body.data.overview.modules.blog);
    assert.ok(Array.isArray(dashRes.body.data.overview.permittedModules));

    const schemaRes = await request(app).get('/api/v1/ai/schemas/project').set('Cookie', cookie);
    assert.equal(schemaRes.status, 200);
    assert.deepEqual(schemaRes.body.data.requiredFields, ['title', 'category']);

    // Verify requireApprovalForWrites cannot be turned off
    const putSettings = await request(app)
      .put('/api/v1/ai/settings')
      .set('Cookie', cookie)
      .send({ activeModel: 'gemini-flash-latest', temperature: 0.3, requireApprovalForWrites: false });
    assert.equal(putSettings.status, 200);
    assert.equal(putSettings.body.data.settings.requireApprovalForWrites, true);
    assert.equal(putSettings.body.data.settings.temperature, 0.3);

    const actRes = await request(app).get('/api/v1/ai/activity').set('Cookie', cookie);
    assert.equal(actRes.status, 200);
    assert.ok(actRes.body.data.length >= 1);
  });

  await t.test('Viewer role is blocked from unauthorized modules and settings modifications', async () => {
    const viewerEmail = `viewer_ai_${Date.now()}@mastercms.test`;
    const hashed = await User.hashPassword('Viewer@123456');
    const viewerUser = await User.create({
      displayName: 'AI Viewer Test',
      email: viewerEmail,
      passwordHash: hashed,
      role: 'viewer',
      status: 'active',
    });

    try {
      const loginRes = await request(app)
        .post('/api/v1/auth/login')
        .send({ email: viewerEmail, password: 'Viewer@123456' });
      assert.equal(loginRes.status, 200);
      const viewerCookie = loginRes.headers['set-cookie'];

      // Viewer lacks media:read -> schema/overview must deny media
      const schemaMedia = await request(app).get('/api/v1/ai/schemas/media').set('Cookie', viewerCookie);
      assert.equal(schemaMedia.status, 403);

      const mediaAnalyze = await request(app)
        .post('/api/v1/ai/media/analyze')
        .set('Cookie', viewerCookie)
        .send({ mediaId: new mongoose.Types.ObjectId().toString() });
      assert.equal(mediaAnalyze.status, 403);

      // Viewer lacks settings:update -> PUT /settings and POST /settings/test must return 403
      const putSettings = await request(app)
        .put('/api/v1/ai/settings')
        .set('Cookie', viewerCookie)
        .send({ activeModel: 'gemini-pro-latest' });
      assert.equal(putSettings.status, 403);

      // Viewer overview only contains permitted read modules (excludes media/sliders)
      const ovRes = await request(app).get('/api/v1/ai/intelligence/overview').set('Cookie', viewerCookie);
      assert.equal(ovRes.status, 200);
      assert.equal(ovRes.body.data.overview.permittedModules.includes('media'), false);
      assert.equal(ovRes.body.data.overview.permittedModules.includes('blog'), true);
    } finally {
      await User.findByIdAndDelete(viewerUser._id);
    }
  });
});
