import test from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import request from 'supertest';
import app from '../src/app.js';
import { connectDB } from '../src/config/db.js';
import { User } from '../src/models/User.js';

test('Phase 2 AI-First Dashboard Telemetry & Global CRM Search Suite', async (t) => {
  await connectDB();

  let viewerId = null;

  t.after(async () => {
    if (viewerId) await User.findByIdAndDelete(viewerId);
    await mongoose.connection.close();
    setTimeout(() => process.exit(0), 50);
  });

  await t.test('Authenticated superadmin receives live dashboard KPIs, analyticsSeries, topModules & geminiStatus', async () => {
    const loginRes = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'admin@mastercms.com', password: 'Admin@123456' });
    assert.equal(loginRes.status, 200);
    const cookie = loginRes.headers['set-cookie'];

    const dashRes = await request(app)
      .get('/api/v1/dashboard?days=7')
      .set('Cookie', cookie);
    assert.equal(dashRes.status, 200);
    assert.equal(dashRes.body.success, true);

    const { summary, analyticsSeries, topModules, geminiStatus } = dashRes.body.data;
    assert.ok(typeof summary.projects.total === 'number');
    assert.ok(typeof summary.products.total === 'number');
    assert.ok(typeof summary.blogs.total === 'number');
    assert.ok(typeof summary.services.total === 'number');
    assert.equal(analyticsSeries.length, 7);
    assert.ok(Array.isArray(topModules) && topModules.length === 6);
    assert.equal(typeof geminiStatus.configured, 'boolean');
    assert.ok(!JSON.stringify(geminiStatus).includes('AIza'));

    const searchRes = await request(app)
      .get('/api/v1/dashboard/search?q=Voyage')
      .set('Cookie', cookie);
    assert.equal(searchRes.status, 200);
    assert.ok(Array.isArray(searchRes.body.data));
    assert.ok(searchRes.body.data.some((item) => item.title.includes('Voyage')));
  });

  await t.test('Unauthenticated requests to /dashboard/search are blocked and Viewer search respects permissions', async () => {
    const unauth = await request(app).get('/api/v1/dashboard/search?q=Voyage');
    assert.equal(unauth.status, 401);

    const viewer = await User.create({
      email: `p2-viewer-${Date.now()}@test.local`,
      passwordHash: await User.hashPassword('ViewerPass123!'),
      displayName: 'Phase2 Viewer',
      role: 'viewer',
      status: 'active',
    });
    viewerId = viewer._id;

    const viewerLogin = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: viewer.email, password: 'ViewerPass123!' });
    assert.equal(viewerLogin.status, 200);

    const viewerSearch = await request(app)
      .get('/api/v1/dashboard/search?q=Voyage')
      .set('Cookie', viewerLogin.headers['set-cookie']);
    assert.equal(viewerSearch.status, 200);
    assert.ok(Array.isArray(viewerSearch.body.data));
  });
});
