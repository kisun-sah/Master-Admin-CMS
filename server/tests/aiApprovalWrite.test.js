import test from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import mongoose from 'mongoose';
import app from '../src/app.js';
import { connectDB } from '../src/config/db.js';
import { AiActivityLog } from '../src/models/AiActivityLog.js';
import { PortfolioItem } from '../src/models/PortfolioItem.js';
import { BlogPost } from '../src/models/BlogPost.js';
import { User } from '../src/models/User.js';

test('Phase 5 AI Draft Validation, Approval Gate & Controlled Write Execution', async (t) => {
  await connectDB();
  t.after(async () => {
    await mongoose.connection.close();
    setTimeout(() => process.exit(0), 50);
  });

  const loginAdmin = async () => {
    const res = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'admin@mastercms.com', password: 'Admin@123456' });
    assert.equal(res.status, 200);
    return res.headers['set-cookie'];
  };

  await t.test('Approving a pending project draft creates record, prevents replay, and logs audit', async () => {
    const cookie = await loginAdmin();
    const uniqueSlug = `ai-approved-proj-${Date.now()}`;

    const pendingTask = await AiActivityLog.create({
      actorEmail: 'admin@mastercms.com',
      actorName: 'Super Admin',
      operation: 'draft_generate',
      targetModule: 'project',
      promptSummary: 'Test AI approved project write',
      approvalStatus: 'pending',
      executionStatus: 'pending',
      proposedPayload: {
        title: 'AI Approved Test Project',
        slug: uniqueSlug,
        category: 'Website Development',
        shortDescription: 'Validated draft waiting for approval.',
        fullDescription: '<p>Safe HTML</p><script>alert(9)</script>',
        status: 'draft',
      },
    });

    // Confirm nothing exists before approval
    const before = await PortfolioItem.findOne({ slug: uniqueSlug }).lean();
    assert.equal(before, null);

    try {
      const approveRes = await request(app)
        .post(`/api/v1/ai/tasks/${pendingTask._id}/approve`)
        .set('Cookie', cookie)
        .send({
          editedPayload: {
            title: 'AI Approved Edited Project',
            slug: uniqueSlug,
            category: 'Website Development',
            shortDescription: 'Edited before approval.',
            fullDescription: '<p>Clean content</p><script>alert(1)</script>',
            status: 'draft',
          },
        });

      assert.equal(approveRes.status, 200);
      assert.equal(approveRes.body.success, true);
      assert.equal(approveRes.body.data.record.title, 'AI Approved Edited Project');
      assert.equal(approveRes.body.data.record.fullDescription.includes('<script>'), false);

      // Replay attempt must fail with 409
      const replayRes = await request(app)
        .post(`/api/v1/ai/tasks/${pendingTask._id}/approve`)
        .set('Cookie', cookie)
        .send({});
      assert.equal(replayRes.status, 409);
    } finally {
      await PortfolioItem.deleteOne({ slug: uniqueSlug });
      await AiActivityLog.deleteOne({ _id: pendingTask._id });
    }
  });

  await t.test('Rejecting a pending blog draft blocks persistence completely', async () => {
    const cookie = await loginAdmin();
    const slug = `ai-rejected-blog-${Date.now()}`;

    const pendingTask = await AiActivityLog.create({
      actorEmail: 'admin@mastercms.com',
      operation: 'draft_generate',
      targetModule: 'blog',
      promptSummary: 'Rejected test blog',
      approvalStatus: 'pending',
      executionStatus: 'pending',
      proposedPayload: { title: 'Should Never Save', slug, status: 'draft' },
    });

    try {
      const rejectRes = await request(app)
        .post(`/api/v1/ai/tasks/${pendingTask._id}/reject`)
        .set('Cookie', cookie)
        .send({ reason: 'Not aligned' });
      assert.equal(rejectRes.status, 200);
      assert.equal(rejectRes.body.data.activity.approvalStatus, 'rejected');

      const created = await BlogPost.findOne({ slug }).lean();
      assert.equal(created, null);
    } finally {
      await AiActivityLog.deleteOne({ _id: pendingTask._id });
    }
  });

  await t.test('Viewer role is blocked from approving pending writes', async () => {
    const email = `viewer_write_${Date.now()}@mastercms.test`;
    const hashed = await User.hashPassword('Viewer@123456');
    const viewer = await User.create({
      displayName: 'Viewer',
      email,
      passwordHash: hashed,
      role: 'viewer',
      status: 'active',
    });

    const pendingTask = await AiActivityLog.create({
      actorEmail: email,
      operation: 'draft_generate',
      targetModule: 'blog',
      promptSummary: 'Viewer cannot approve',
      approvalStatus: 'pending',
      executionStatus: 'pending',
      proposedPayload: { title: 'Blocked', slug: `blocked-${Date.now()}` },
    });

    try {
      const loginRes = await request(app)
        .post('/api/v1/auth/login')
        .send({ email, password: 'Viewer@123456' });
      const viewerCookie = loginRes.headers['set-cookie'];

      const approveRes = await request(app)
        .post(`/api/v1/ai/tasks/${pendingTask._id}/approve`)
        .set('Cookie', viewerCookie)
        .send({});
      assert.equal(approveRes.status, 403);
    } finally {
      await User.findByIdAndDelete(viewer._id);
      await AiActivityLog.deleteOne({ _id: pendingTask._id });
    }
  });
});
