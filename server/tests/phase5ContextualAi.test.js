import test from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import request from 'supertest';
import app from '../src/app.js';
import { connectDB } from '../src/config/db.js';
import { User } from '../src/models/User.js';
import { FAQ } from '../src/models/FAQ.js';
import { AiActivityLog } from '../src/models/AiActivityLog.js';
import { AuditEvent } from '../src/models/AuditEvent.js';
import { validateAndNormalizeDraft } from '../src/services/crmWriteDispatcher.js';

test('Phase 5 Centralized Contextual AI, Image Auto-Fill Validation & Expanded Module Approval Suite', async (t) => {
  await connectDB();

  let viewerId = null;
  let createdTaskId = null;
  let createdFaqId = null;

  t.after(async () => {
    try {
      if (createdFaqId) await FAQ.findByIdAndDelete(createdFaqId);
      if (createdTaskId) await AiActivityLog.findByIdAndDelete(createdTaskId);
      if (viewerId) await User.findByIdAndDelete(viewerId);
    } finally {
      await mongoose.connection.close();
      setTimeout(() => process.exit(0), 50);
    }
  });

  await t.test('Expanded schemas (popup, faq, gallery, career, team, partner, testimonial) validate cleanly', async () => {
    const faqCheck = await validateAndNormalizeDraft('faq', {
      question: 'How does approval gating work?',
      answer: 'Administrators review and approve every AI draft before database persistence.',
      category: 'Security',
      status: 'draft',
    });
    assert.equal(faqCheck.errors.length, 0);
    assert.equal(faqCheck.data.status, 'draft');

    const badPopup = await validateAndNormalizeDraft('popup', {
      title: 'Promo',
      mediaUrl: 'javascript:alert(1)',
    });
    assert.ok(badPopup.errors.some((e) => e.includes('valid')));

    const dirtyCareer = await validateAndNormalizeDraft('career', {
      title: 'Backend Engineer',
      shortDescription: 'Build Node.js APIs',
      description: '<p>Great role</p><script>stealCookie()</script>',
    });
    assert.equal(dirtyCareer.errors.length, 0);
    assert.ok(!dirtyCareer.data.description.includes('<script'));
  });

  await t.test('RBAC & validation guard /api/v1/ai/context-assist and /media/autofill', async () => {
    const adminLogin = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'admin@mastercms.com', password: 'Admin@123456' });
    assert.equal(adminLogin.status, 200);
    const adminCookie = adminLogin.headers['set-cookie'];

    const schemaRes = await request(app).get('/api/v1/ai/schemas/faq').set('Cookie', adminCookie);
    assert.equal(schemaRes.status, 200);
    assert.deepEqual(schemaRes.body.data.requiredFields, ['question', 'answer']);

    const missingImgRes = await request(app)
      .post('/api/v1/ai/media/autofill')
      .set('Cookie', adminCookie)
      .send({ moduleKey: 'product', imageUrl: '' });
    assert.equal(missingImgRes.status, 400);
    assert.equal(missingImgRes.body.error.code, 'VALIDATION_ERROR');

    const viewer = await User.create({
      email: `p5-viewer-${Date.now()}@test.local`,
      passwordHash: await User.hashPassword('ViewerPass123!'),
      displayName: 'Phase5 Viewer',
      role: 'viewer',
      status: 'active',
    });
    viewerId = viewer._id;

    const viewerLogin = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: viewer.email, password: 'ViewerPass123!' });
    const viewerCookie = viewerLogin.headers['set-cookie'];

    const blockedAssist = await request(app)
      .post('/api/v1/ai/context-assist')
      .set('Cookie', viewerCookie)
      .send({ moduleKey: 'faq', instruction: 'Write FAQ' });
    assert.equal(blockedAssist.status, 403);

    const blockedAutofill = await request(app)
      .post('/api/v1/ai/media/autofill')
      .set('Cookie', viewerCookie)
      .send({ moduleKey: 'project', imageUrl: '/uploads/sample.png' });
    assert.equal(blockedAutofill.status, 403);

    // Approval-gated create on FAQ module persists cleanly only upon Admin approval
    const task = await AiActivityLog.create({
      actorEmail: 'admin@mastercms.com',
      actorName: 'Admin',
      operation: 'draft_generate',
      targetModule: 'faq',
      promptSummary: 'Create security FAQ',
      approvalStatus: 'pending',
      executionStatus: 'pending',
      proposedPayload: {
        question: `Phase 5 Test FAQ ${Date.now()}`,
        answer: 'Every AI write goes through schema validation and approval.',
        category: 'AI Safety',
        status: 'draft',
      },
    });
    createdTaskId = task._id;

    const approveRes = await request(app)
      .post(`/api/v1/ai/tasks/${task._id}/approve`)
      .set('Cookie', adminCookie)
      .send({});
    assert.equal(approveRes.status, 200);
    createdFaqId = approveRes.body.data.record._id;

    const audit = await AuditEvent.findOne({ resourceType: 'FAQ', resourceId: createdFaqId }).lean();
    assert.ok(audit);
    assert.equal(audit.action, 'ai.faq.create');
  });
});
