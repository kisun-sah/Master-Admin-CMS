import test from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import app from '../src/app.js';
import { connectDB } from '../src/config/db.js';
import { User } from '../src/models/User.js';
import { BlogPost } from '../src/models/BlogPost.js';
import { AiConversation } from '../src/models/AiConversation.js';
import { AiActivityLog } from '../src/models/AiActivityLog.js';
import { MediaAsset } from '../src/models/MediaAsset.js';
import { validateAndNormalizeDraft } from '../src/services/crmWriteDispatcher.js';

function createCookieJar() {
  let cookieHeader = '';
  return {
    capture(res) {
      const setCookie = res.headers.get('set-cookie');
      if (setCookie) cookieHeader = setCookie.split(';')[0];
    },
    get() {
      return cookieHeader;
    },
  };
}

// 1x1 transparent PNG bytes for clean upload validation test
const TINY_PNG_BYTES = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
  'base64'
);

test('Phase 7 Security, RBAC, XSS, Upload Validation & Isolation Suite', async (t) => {
  await connectDB();

  let viewerUserId = null;
  let viewerEmail = '';
  const createdIds = {
    blogId: null,
    convoId: null,
    taskId: null,
    mediaId: null,
  };

  const server = app.listen(0);
  const baseUrl = `http://127.0.0.1:${server.address().port}`;
  const adminJar = createCookieJar();
  const viewerJar = createCookieJar();

  t.after(async () => {
    try {
      if (createdIds.blogId) await BlogPost.findByIdAndDelete(createdIds.blogId);
      if (createdIds.convoId) await AiConversation.findByIdAndDelete(createdIds.convoId);
      if (createdIds.taskId) await AiActivityLog.findByIdAndDelete(createdIds.taskId);
      if (createdIds.mediaId) {
        await MediaAsset.findByIdAndDelete(createdIds.mediaId);
      }
      if (viewerUserId) await User.findByIdAndDelete(viewerUserId);
    } finally {
      await new Promise((resolve) => server.close(resolve));
      await mongoose.connection.close();
      setTimeout(() => process.exit(0), 50);
    }
  });

  await t.test('Setup: Authenticate Superadmin & isolated Viewer account', async () => {
    const adminLogin = await fetch(`${baseUrl}/api/v1/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: process.env.DEFAULT_ADMIN_EMAIL || 'admin@mastercms.com',
        password: process.env.DEFAULT_ADMIN_PASSWORD || 'Admin@123456',
      }),
    });
    assert.equal(adminLogin.status, 200);
    adminJar.capture(adminLogin);

    viewerEmail = `sec-viewer-${Date.now()}@test.local`;
    const viewerUser = await User.create({
      email: viewerEmail,
      passwordHash: await User.hashPassword('ViewerPass123!'),
      displayName: 'Security Viewer',
      role: 'viewer',
      status: 'active',
    });
    viewerUserId = viewerUser._id;

    const viewerLogin = await fetch(`${baseUrl}/api/v1/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: viewerEmail, password: 'ViewerPass123!' }),
    });
    assert.equal(viewerLogin.status, 200);
    viewerJar.capture(viewerLogin);
  });

  await t.test('XSS & Protocol Guard: Blog POST and AI Draft validation strip unsafe payloads', async () => {
    const dirtyHtml =
      '<h2>Safe Title</h2><p>Valid text</p><script>alert("xss")</script><img src="/uploads/sample.png" onerror="alert(1)" /><a href="javascript:alert(2)">Bad</a>';

    const blogRes = await fetch(`${baseUrl}/api/v1/blogs`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: adminJar.get() },
      body: JSON.stringify({
        title: 'Security XSS Blog Test',
        slug: `security-xss-blog-${Date.now()}`,
        excerpt: 'Testing HTML sanitization',
        body: dirtyHtml,
        status: 'draft',
      }),
    });
    const blogData = await blogRes.json();
    assert.equal(blogRes.status, 201);
    createdIds.blogId = blogData.data._id;

    const savedBody = blogData.data.body;
    assert.ok(savedBody.includes('<h2>Safe Title</h2>'));
    assert.ok(!savedBody.includes('<script'));
    assert.ok(!savedBody.includes('onerror'));
    assert.ok(!savedBody.includes('javascript:'));

    const draftCheck = await validateAndNormalizeDraft('project', {
      title: 'Unsafe Image Draft',
      featuredImage: 'javascript:alert(1)',
      fullDescription: '<p>Clean</p><script>steal()</script>',
    });
    assert.ok(draftCheck.errors.some((e) => e.toLowerCase().includes('featured image')));
    assert.ok(!draftCheck.data.fullDescription.includes('<script'));
  });

  await t.test('RBAC & Task Rejection Guard: Viewer blocked from AI writes, settings & rejections', async () => {
    const pendingTask = await AiActivityLog.create({
      actorId: viewerUserId,
      operation: 'draft_generate',
      targetModule: 'project',
      promptSummary: 'Pending security check task',
      approvalStatus: 'pending',
      executionStatus: 'pending',
      proposedPayload: { title: 'Test Project', category: 'Website Development' },
    });
    createdIds.taskId = pendingTask._id;

    const writingRes = await fetch(`${baseUrl}/api/v1/ai/writing`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: viewerJar.get() },
      body: JSON.stringify({ action: 'improve', text: 'Hello world' }),
    });
    assert.equal(writingRes.status, 403);

    const approveRes = await fetch(`${baseUrl}/api/v1/ai/tasks/${pendingTask._id}/approve`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: viewerJar.get() },
      body: JSON.stringify({}),
    });
    assert.equal(approveRes.status, 403);

    const rejectRes = await fetch(`${baseUrl}/api/v1/ai/tasks/${pendingTask._id}/reject`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: viewerJar.get() },
      body: JSON.stringify({ reason: 'Unauthorized attempt' }),
    });
    assert.equal(rejectRes.status, 403);
  });

  await t.test('Conversation Isolation: Non-owner cannot read or delete another user conversation', async () => {
    const meRes = await fetch(`${baseUrl}/api/v1/auth/me`, {
      headers: { Cookie: adminJar.get() },
    });
    const meJson = await meRes.json();
    const meUser = meJson.data?.user || meJson.data || {};
    const adminUserId = meUser.id || meUser._id;
    assert.ok(adminUserId, 'Expected authenticated admin user ID from /auth/me');

    const adminConvo = await AiConversation.create({
      userId: adminUserId,
      userEmail: meUser.email || 'admin@mastercms.com',
      title: 'Private Admin Strategy',
      messages: [{ role: 'user', content: 'Confidential roadmap', toolsUsed: [] }],
    });
    createdIds.convoId = adminConvo._id;

    const readAttempt = await fetch(`${baseUrl}/api/v1/ai/conversations/${adminConvo._id}`, {
      headers: { Cookie: viewerJar.get() },
    });
    assert.equal(readAttempt.status, 404);

    const deleteAttempt = await fetch(`${baseUrl}/api/v1/ai/conversations/${adminConvo._id}`, {
      method: 'DELETE',
      headers: { Cookie: viewerJar.get() },
    });
    assert.equal(deleteAttempt.status, 404);
  });

  await t.test('Upload Validation: Rejects spoofed executable/HTML extensions with 400 and allows valid PNG', async () => {
    const badForm = new FormData();
    badForm.append('files', new Blob(['<script>alert(1)</script>'], { type: 'image/png' }), 'evil.html');
    const badUpload = await fetch(`${baseUrl}/api/v1/media/upload`, {
      method: 'POST',
      headers: { Cookie: adminJar.get() },
      body: badForm,
    });
    const badJson = await badUpload.json();
    assert.equal(badUpload.status, 400);
    assert.equal(badJson.error.code, 'UNSUPPORTED_MEDIA_TYPE');

    const goodForm = new FormData();
    goodForm.append('files', new Blob([TINY_PNG_BYTES], { type: 'image/png' }), 'phase7-valid.png');
    const goodUpload = await fetch(`${baseUrl}/api/v1/media/upload`, {
      method: 'POST',
      headers: { Cookie: adminJar.get() },
      body: goodForm,
    });
    const goodJson = await goodUpload.json();
    assert.equal(goodUpload.status, 201);
    assert.equal(goodJson.data.length, 1);
    createdIds.mediaId = goodJson.data[0]._id;

    // Delete test upload cleanly via API to remove both DB record and disk file
    const delRes = await fetch(`${baseUrl}/api/v1/media/${createdIds.mediaId}`, {
      method: 'DELETE',
      headers: { Cookie: adminJar.get() },
    });
    assert.equal(delRes.status, 200);
    createdIds.mediaId = null;
  });

  await t.test('Input Bounds & Secret Non-Leakage across AI and Public endpoints', async () => {
    const oversizedMsg = 'A'.repeat(4005);
    const chatRes = await fetch(`${baseUrl}/api/v1/ai/assistant/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: adminJar.get() },
      body: JSON.stringify({ message: oversizedMsg }),
    });
    const chatJson = await chatRes.json();
    assert.equal(chatRes.status, 400);
    assert.equal(chatJson.error.code, 'VALIDATION_ERROR');

    const [statusRes, settingsRes, publicRes] = await Promise.all([
      fetch(`${baseUrl}/api/v1/ai/status`, { headers: { Cookie: adminJar.get() } }),
      fetch(`${baseUrl}/api/v1/ai/settings`, { headers: { Cookie: adminJar.get() } }),
      fetch(`${baseUrl}/api/v1/settings/public`),
    ]);
    const rawDump = JSON.stringify([
      await statusRes.json(),
      await settingsRes.json(),
      await publicRes.json(),
    ]);
    assert.ok(!rawDump.includes('GEMINI_API_KEY'));
    assert.ok(!/AIza[0-9A-Za-z_-]{20,}/.test(rawDump));
    assert.ok(!/AQ\.[0-9A-Za-z._-]{20,}/.test(rawDump));
  });
});
