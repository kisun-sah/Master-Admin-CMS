import test from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import mongoose from 'mongoose';
import app from '../src/app.js';
import { connectDB } from '../src/config/db.js';
import { detectAssistantCrudIntent } from '../src/services/crmWriteDispatcher.js';
import { AiActivityLog } from '../src/models/AiActivityLog.js';
import { AuditEvent } from '../src/models/AuditEvent.js';
import { Popup } from '../src/models/Popup.js';
import { FAQ } from '../src/models/FAQ.js';
import { Service } from '../src/models/Service.js';
import { User } from '../src/models/User.js';

test('Phase 7 Natural-Language AI CRUD, Approval Workflows, Verification & Audit Logging Suite', async (t) => {
  await connectDB();
  t.after(async () => {
    await mongoose.connection.close();
    setTimeout(() => process.exit(process.exitCode || 0), 50);
  });

  const loginAs = async (email, password) => {
    const res = await request(app)
      .post('/api/v1/auth/login')
      .send({ email, password });
    assert.equal(res.status, 200);
    return res.headers['set-cookie'];
  };

  await t.test('detectAssistantCrudIntent accurately classifies natural-language read, create, update, batch & delete', () => {
    const permitted = ['project', 'product', 'blog', 'service', 'popup', 'faq'];

    const q1 = detectAssistantCrudIntent('Find all published blogs.', permitted);
    assert.equal(q1.operationType, 'read');
    assert.equal(q1.primaryModule, 'blog');
    assert.equal(q1.statusFilter, 'published');

    const q2 = detectAssistantCrudIntent('Show me all draft projects.', permitted);
    assert.equal(q2.operationType, 'read');
    assert.equal(q2.primaryModule, 'project');
    assert.equal(q2.statusFilter, 'draft');

    const q3 = detectAssistantCrudIntent('Create a new popup announcing our latest service.', permitted);
    assert.equal(q3.operationType, 'create');
    assert.equal(q3.primaryModule, 'popup');

    const q4 = detectAssistantCrudIntent('Update the short description of the selected service.', permitted);
    assert.equal(q4.operationType, 'update');
    assert.equal(q4.primaryModule, 'service');

    const q5 = detectAssistantCrudIntent('Create five FAQs based on this service.', permitted);
    assert.equal(q5.operationType, 'batch_create');
    assert.equal(q5.primaryModule, 'faq');
    assert.equal(q5.batchCount, 5);

    const q6 = detectAssistantCrudIntent('Delete the outdated popup.', permitted);
    assert.equal(q6.operationType, 'delete');
    assert.equal(q6.primaryModule, 'popup');
  });

  await t.test('Approval-gated update, batch create, and verified delete persist AuditLog & AiActivityLog', async () => {
    const cookie = await loginAs('admin@mastercms.com', 'Admin@123456');
    const uniqueSlug = `p7-service-${Date.now()}`;
    const service = await Service.create({
      title: 'Phase 7 Cloud Service',
      slug: uniqueSlug,
      shortDescription: 'Original description.',
      content: '<p>Initial details.</p>',
      status: 'draft',
    });

    const createdPopup = await Popup.create({
      title: `Phase 7 Temporary Popup ${Date.now()}`,
      content: 'To be deleted cleanly.',
      status: 'inactive',
    });

    const createdFaqIds = [];
    const createdTaskIds = [];

    try {
      // 1) Staged Update with verification & AuditLog
      const updateTask = await AiActivityLog.create({
        actorEmail: 'admin@mastercms.com',
        operation: 'draft_generate',
        targetModule: 'service',
        targetRecordId: String(service._id),
        promptSummary: 'Update short description of service',
        approvalStatus: 'pending',
        executionStatus: 'pending',
        beforeSnapshot: service.toObject(),
        proposedPayload: {
          title: 'Phase 7 Cloud Service',
          slug: uniqueSlug,
          shortDescription: 'AI refined cloud architecture summary.',
          content: '<p>Updated safe content</p>',
          status: 'draft',
        },
      });
      createdTaskIds.push(updateTask._id);

      const approveUpdateRes = await request(app)
        .post(`/api/v1/ai/tasks/${updateTask._id}/approve`)
        .set('Cookie', cookie)
        .send({});
      assert.equal(approveUpdateRes.status, 200);
      assert.equal(approveUpdateRes.body.data.verification.verified, true);
      assert.equal(approveUpdateRes.body.data.record.shortDescription, 'AI refined cloud architecture summary.');

      const updateAudit = await AuditEvent.findOne({ action: 'ai.service.update', resourceId: String(service._id) }).lean();
      assert.ok(updateAudit);

      // 2) Batch Create (e.g. multiple FAQs) with verification
      const batchTask = await AiActivityLog.create({
        actorEmail: 'admin@mastercms.com',
        operation: 'draft_generate',
        targetModule: 'faq',
        promptSummary: 'Create batch FAQs',
        approvalStatus: 'pending',
        executionStatus: 'pending',
        proposedPayload: {
          _action: 'batch_create',
          items: [
            { question: `P7 Q1 ${Date.now()}`, answer: 'P7 Answer 1', category: 'General', status: 'draft' },
            { question: `P7 Q2 ${Date.now()}`, answer: 'P7 Answer 2', category: 'General', status: 'draft' },
          ],
        },
      });
      createdTaskIds.push(batchTask._id);

      const batchRes = await request(app)
        .post(`/api/v1/ai/tasks/${batchTask._id}/approve`)
        .set('Cookie', cookie)
        .send({});
      assert.equal(batchRes.status, 200);
      assert.equal(batchRes.body.data.verification.verified, true);
      assert.equal(batchRes.body.data.record.batchCount, 2);
      for (const item of batchRes.body.data.record.items) {
        createdFaqIds.push(item._id);
      }

      // 3) Stage Delete via /ai/generator/draft actionMode='delete' & approve
      const stageDeleteRes = await request(app)
        .post('/api/v1/ai/generator/draft')
        .set('Cookie', cookie)
        .send({
          moduleKey: 'popup',
          actionMode: 'delete',
          targetId: String(createdPopup._id),
          instruction: 'Remove temporary popup',
        });
      assert.equal(stageDeleteRes.status, 200);
      assert.equal(stageDeleteRes.body.data.actionType, 'delete');
      const deleteTaskId = stageDeleteRes.body.data.taskId;
      createdTaskIds.push(deleteTaskId);

      // Verify record STILL exists before approval
      const stillThere = await Popup.findById(createdPopup._id).lean();
      assert.ok(stillThere);

      const approveDelRes = await request(app)
        .post(`/api/v1/ai/tasks/${deleteTaskId}/approve`)
        .set('Cookie', cookie)
        .send({});
      assert.equal(approveDelRes.status, 200);
      assert.equal(approveDelRes.body.data.verification.verified, true);

      const goneAfter = await Popup.findById(createdPopup._id).lean();
      assert.equal(goneAfter, null);

      const delAudit = await AuditEvent.findOne({ action: 'ai.popup.delete', resourceId: String(createdPopup._id) }).lean();
      assert.ok(delAudit);
    } finally {
      await Service.deleteOne({ _id: service._id });
      await Popup.deleteOne({ _id: createdPopup._id });
      if (createdFaqIds.length > 0) await FAQ.deleteMany({ _id: { $in: createdFaqIds } });
      await AiActivityLog.deleteMany({ _id: { $in: createdTaskIds } });
      await AuditEvent.deleteMany({
        resourceId: { $in: [String(service._id), String(createdPopup._id), ...createdTaskIds.map(String)] },
      });
    }
  });

  await t.test('Viewer role is strictly forbidden from staging AI delete or approving writes', async () => {
    const email = `viewer_p7_${Date.now()}@mastercms.test`;
    const hashed = await User.hashPassword('Viewer@123456');
    const viewer = await User.create({
      displayName: 'Viewer P7',
      email,
      passwordHash: hashed,
      role: 'viewer',
      status: 'active',
    });

    try {
      const viewerCookie = await loginAs(email, 'Viewer@123456');
      const res = await request(app)
        .post('/api/v1/ai/generator/draft')
        .set('Cookie', viewerCookie)
        .send({
          moduleKey: 'popup',
          actionMode: 'delete',
          targetId: new mongoose.Types.ObjectId().toString(),
          instruction: 'Unauthorized delete test',
        });
      assert.equal(res.status, 403);
    } finally {
      await User.deleteOne({ _id: viewer._id });
    }
  });
});
