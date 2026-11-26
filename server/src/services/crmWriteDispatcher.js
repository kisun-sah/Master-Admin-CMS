import { PortfolioItem } from '../models/PortfolioItem.js';
import { PortfolioCategory } from '../models/PortfolioCategory.js';
import { BlogPost } from '../models/BlogPost.js';
import { Page } from '../models/Page.js';
import { Service } from '../models/Service.js';
import { Slider } from '../models/Slider.js';
import { sanitizeRichHtml } from '../utils/htmlSanitizer.js';
import { generateWithGemini } from './geminiService.js';
import {
  MODULE_DEFINITIONS,
  getModuleSchema,
  getRecordDetails,
  loadLocalImageAsInlineData,
  userHasPermission,
} from './crmToolsService.js';
import { recordAudit } from './auditService.js';

function slugify(value) {
  return String(value || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function isSafeMediaRef(url) {
  if (!url) return true;
  const trimmed = String(url).trim();
  if (/^(javascript|data|vbscript):/i.test(trimmed)) return false;
  return /^(https?:\/\/|\/uploads\/|\/assets\/)/i.test(trimmed);
}

/**
 * Normalizes, sanitizes, and validates an AI-proposed or user-edited draft against the target module schema.
 */
export async function validateAndNormalizeDraft(
  moduleKey,
  rawPayload = {},
  { isUpdate = false, targetId = null, fallbackImageUrl = '' } = {}
) {
  const def = MODULE_DEFINITIONS[moduleKey];
  if (!def) {
    const err = new Error(`Unsupported CRM module: '${moduleKey}'.`);
    err.status = 400;
    err.code = 'INVALID_MODULE';
    throw err;
  }

  const errors = [];
  const warnings = [];
  const p = rawPayload && typeof rawPayload === 'object' ? { ...rawPayload } : {};
  let data = {};

  if (moduleKey === 'project' || moduleKey === 'product') {
    const title = String(p.title || '').trim();
    const category = String(p.category || '').trim() || (moduleKey === 'product' ? 'Custom ERP & CRM' : 'Website Development');
    const slug = slugify(p.slug || title);
    const allowedStatuses = ['draft', 'published', 'archived', 'in-development', 'live', 'completed'];
    const status = allowedStatuses.includes(p.status) ? p.status : 'draft';
    const featuredImage = String(p.featuredImage ?? fallbackImageUrl ?? '').trim();

    if (!title) errors.push('Title is required.');
    if (!category) errors.push('Category is required.');
    if (!slug) errors.push('Valid URL slug is required.');
    if (!isSafeMediaRef(featuredImage)) errors.push('Featured image must be a valid /uploads/ path or http(s) URL.');

    data = {
      itemType: moduleKey,
      title,
      slug,
      category,
      subcategory: String(p.subcategory || '').trim(),
      shortDescription: String(p.shortDescription || '').trim(),
      fullDescription: sanitizeRichHtml(p.fullDescription || ''),
      featuredImage,
      status,
      isFeatured: Boolean(p.isFeatured),
      features: Array.isArray(p.features)
        ? p.features
            .filter((f) => f && f.title)
            .slice(0, 12)
            .map((f, idx) => ({
              title: String(f.title).trim(),
              description: String(f.description || '').trim(),
              icon: String(f.icon || 'CheckCircle'),
              order: idx + 1,
            }))
        : [],
      faqs: Array.isArray(p.faqs)
        ? p.faqs
            .filter((q) => q && q.question && q.answer)
            .slice(0, 10)
            .map((q, idx) => ({
              question: String(q.question).trim(),
              answer: String(q.answer).trim(),
              order: idx + 1,
              isActive: true,
            }))
        : [],
      technicalDetails: p.technicalDetails && typeof p.technicalDetails === 'object' ? p.technicalDetails : {},
      seo: {
        metaTitle: String(p.seo?.metaTitle || '').slice(0, 70),
        metaDescription: String(p.seo?.metaDescription || '').slice(0, 170),
        focusKeywords: Array.isArray(p.seo?.focusKeywords) ? p.seo.focusKeywords.map(String) : [],
        robotsIndex: p.seo?.robotsIndex !== false,
        robotsFollow: p.seo?.robotsFollow !== false,
      },
    };

    if (slug) {
      const conflict = await PortfolioItem.findOne({
        slug,
        ...(isUpdate && targetId ? { _id: { $ne: targetId } } : {}),
      }).lean();
      if (conflict) {
        warnings.push(`Slug '${slug}' already exists; a unique suffix will be appended or you can edit it.`);
        if (!isUpdate) {
          data.slug = `${slug}-${Date.now().toString().slice(-4)}`;
        }
      }
    }
  } else if (moduleKey === 'blog') {
    const title = String(p.title || '').trim();
    const slug = slugify(p.slug || title);
    const allowedStatuses = ['draft', 'published', 'scheduled', 'archived'];
    const status = allowedStatuses.includes(p.status) ? p.status : 'draft';
    const featuredImage = String(p.featuredImage ?? fallbackImageUrl ?? '').trim();

    if (!title) errors.push('Blog title is required.');
    if (!slug) errors.push('Valid URL slug is required.');
    if (!isSafeMediaRef(featuredImage)) errors.push('Featured image URL is unsafe or invalid.');

    data = {
      title,
      slug,
      excerpt: String(p.excerpt || '').trim(),
      body: sanitizeRichHtml(p.body || ''),
      featuredImage,
      category: String(p.category || 'Insights').trim(),
      tags: Array.isArray(p.tags)
        ? p.tags.map((t) => String(t).trim()).filter(Boolean)
        : String(p.tags || '')
            .split(',')
            .map((t) => t.trim())
            .filter(Boolean),
      status,
      featured: Boolean(p.featured),
      seo: {
        title: String(p.seo?.title || '').slice(0, 70),
        metaDescription: String(p.seo?.metaDescription || '').slice(0, 170),
        canonicalUrl: String(p.seo?.canonicalUrl || '').trim(),
        robots: String(p.seo?.robots || 'index, follow'),
      },
    };

    if (slug) {
      const conflict = await BlogPost.findOne({
        slug,
        isDeleted: false,
        ...(isUpdate && targetId ? { _id: { $ne: targetId } } : {}),
      }).lean();
      if (conflict) {
        warnings.push(`Slug '${slug}' already exists; adjusted automatically.`);
        if (!isUpdate) data.slug = `${slug}-${Date.now().toString().slice(-4)}`;
      }
    }
  } else if (moduleKey === 'slider') {
    const title = String(p.title || '').trim();
    const mediaUrl = String(p.mediaUrl ?? fallbackImageUrl ?? '').trim();
    const status = ['active', 'inactive'].includes(p.status) ? p.status : 'inactive';

    if (!title) errors.push('Slider title is required.');
    if (!mediaUrl) errors.push('Slider mediaUrl is required (attach or select an image from Media Library).');
    if (mediaUrl && !isSafeMediaRef(mediaUrl)) errors.push('Slider mediaUrl must be a valid /uploads/ path or http(s) URL.');

    data = {
      title,
      subtitle: String(p.subtitle || '').trim(),
      mediaType: p.mediaType === 'video' ? 'video' : 'image',
      mediaUrl,
      mobileMediaUrl: String(p.mobileMediaUrl || '').trim(),
      ctaText: String(p.ctaText || 'Discover More').trim(),
      ctaLink: String(p.ctaLink || '/contact').trim(),
      order: Number(p.order) || 0,
      status,
    };
  } else if (moduleKey === 'service') {
    const title = String(p.title || '').trim();
    const slug = slugify(p.slug || title);
    const status = ['draft', 'published', 'archived'].includes(p.status) ? p.status : 'draft';
    const featuredImage = String(p.featuredImage ?? fallbackImageUrl ?? '').trim();

    if (!title) errors.push('Service title is required.');
    if (!slug) errors.push('Valid URL slug is required.');
    if (!isSafeMediaRef(featuredImage)) errors.push('Featured image URL is invalid.');

    data = {
      title,
      slug,
      shortDescription: String(p.shortDescription || '').trim(),
      content: sanitizeRichHtml(p.content || ''),
      featuredImage,
      category: String(p.category || 'General').trim(),
      status,
      featured: Boolean(p.featured),
      ctaLabel: String(p.ctaLabel || 'Learn More').trim(),
      ctaLink: String(p.ctaLink || '/contact').trim(),
      seo: {
        title: String(p.seo?.title || '').slice(0, 70),
        metaDescription: String(p.seo?.metaDescription || '').slice(0, 170),
        robots: String(p.seo?.robots || 'index, follow'),
      },
    };

    if (slug) {
      const conflict = await Service.findOne({
        slug,
        isDeleted: false,
        ...(isUpdate && targetId ? { _id: { $ne: targetId } } : {}),
      }).lean();
      if (conflict && !isUpdate) {
        data.slug = `${slug}-${Date.now().toString().slice(-4)}`;
        warnings.push(`Slug '${slug}' already exists; adjusted automatically.`);
      }
    }
  } else if (moduleKey === 'page') {
    const title = String(p.title || '').trim();
    const slug = slugify(p.slug || title);
    const status = ['draft', 'published', 'archived'].includes(p.status) ? p.status : 'draft';
    const featuredImage = String(p.featuredImage ?? fallbackImageUrl ?? '').trim();

    if (!title) errors.push('Page title is required.');
    if (!slug) errors.push('Valid URL slug is required.');
    if (!isSafeMediaRef(featuredImage)) errors.push('Featured image URL is invalid.');

    const allowedBlockTypes = ['hero', 'rich_text', 'features', 'cta', 'stats', 'faq', 'testimonials', 'image_gallery', 'spacer'];
    const blocks = Array.isArray(p.blocks)
      ? p.blocks
          .filter((b) => b && allowedBlockTypes.includes(b.type))
          .slice(0, 10)
          .map((b, idx) => ({
            type: b.type,
            title: String(b.title || '').trim(),
            content: sanitizeRichHtml(b.content || ''),
            mediaUrl: isSafeMediaRef(b.mediaUrl) ? String(b.mediaUrl || '') : '',
            buttonText: String(b.buttonText || '').trim(),
            buttonLink: String(b.buttonLink || '').trim(),
            order: idx + 1,
          }))
      : [];

    data = {
      title,
      slug,
      excerpt: String(p.excerpt || '').trim(),
      featuredImage,
      layout: ['default', 'landing', 'full_width', 'sidebar'].includes(p.layout) ? p.layout : 'default',
      status,
      blocks,
      seo: {
        title: String(p.seo?.title || '').slice(0, 70),
        metaDescription: String(p.seo?.metaDescription || '').slice(0, 170),
        robots: String(p.seo?.robots || 'index, follow'),
      },
    };

    if (slug) {
      const conflict = await Page.findOne({
        slug,
        isDeleted: false,
        ...(isUpdate && targetId ? { _id: { $ne: targetId } } : {}),
      }).lean();
      if (conflict && !isUpdate) {
        data.slug = `${slug}-${Date.now().toString().slice(-4)}`;
        warnings.push(`Slug '${slug}' already exists; adjusted automatically.`);
      }
    }
  } else {
    errors.push(`Draft creation is not supported for module '${moduleKey}'.`);
  }

  return { data, errors, warnings };
}

/**
 * Generates a schema-validated draft using Gemini without persisting any target CRM record.
 */
export async function generateSchemaAwareDraft({
  user,
  moduleKey,
  instruction,
  imageUrl = '',
  category = '',
  desiredStatus = 'draft',
  targetId = null,
  aiSettings,
}) {
  const def = MODULE_DEFINITIONS[moduleKey];
  if (!def) {
    const err = new Error(`Unsupported CRM module: '${moduleKey}'.`);
    err.status = 400;
    err.code = 'INVALID_MODULE';
    throw err;
  }

  const requiredPerm = targetId ? def.updatePerm : def.createPerm;
  if (!(await userHasPermission(user, requiredPerm))) {
    const err = new Error(`Forbidden: missing permission '${requiredPerm}'.`);
    err.status = 403;
    err.code = 'FORBIDDEN';
    throw err;
  }

  if (aiSettings?.enabledModules?.length && !aiSettings.enabledModules.includes(moduleKey)) {
    const err = new Error(`AI Studio generation is currently disabled for '${moduleKey}' in AI Settings.`);
    err.status = 403;
    err.code = 'MODULE_DISABLED';
    throw err;
  }

  const schemaInfo = await getModuleSchema(user, moduleKey);
  const existingRecord = targetId ? await getRecordDetails(user, moduleKey, targetId) : null;
  const inlineImage = imageUrl ? loadLocalImageAsInlineData(imageUrl) : null;

  const prompt = `Generate a structured JSON draft for the CRM "${moduleKey}" module matching its exact schema.

Administrator Instruction:
${instruction}

Preferred Category: ${category || '(choose most suitable from referenceData or general)'}
Desired Initial Status: ${desiredStatus || 'draft'}
Attached Image URL (DO NOT invent external image URLs — use this exact string if non-empty, otherwise leave image URL empty ""): ${imageUrl || '""'}
Module Schema & Valid Categories:
${JSON.stringify(schemaInfo, null, 2)}
${existingRecord ? `\nExisting Record to Update:\n${JSON.stringify(existingRecord, null, 2)}` : ''}

Return ONLY valid JSON matching the module fields:
${
  moduleKey === 'project' || moduleKey === 'product'
    ? `{
  "title": "...",
  "slug": "kebab-case-slug",
  "category": "...",
  "subcategory": "...",
  "shortDescription": "1-2 sentences",
  "fullDescription": "<p>Rich HTML overview...</p><h3>Key Highlights</h3><ul><li>...</li></ul>",
  "featuredImage": "${imageUrl || ''}",
  "status": "${desiredStatus || 'draft'}",
  "isFeatured": false,
  "features": [{ "title": "...", "description": "..." }],
  "faqs": [{ "question": "...", "answer": "..." }],
  "technicalDetails": ${moduleKey === 'project' ? '{"techStack":["React","Node.js"],"clientIndustry":"...","developmentStatus":"live"}' : '{"productVersion":"1.0.0","supportedPlatforms":["Web"],"pricingModel":"One-time","licenseType":"Commercial"}'},
  "seo": { "metaTitle": "<=60 chars", "metaDescription": "<=155 chars" }
}`
    : moduleKey === 'blog'
    ? `{
  "title": "...",
  "slug": "kebab-case-slug",
  "excerpt": "1-2 sentence summary",
  "body": "<h2>...</h2><p>Clean semantic HTML article...</p>",
  "featuredImage": "${imageUrl || ''}",
  "category": "${category || 'Insights'}",
  "tags": ["tag1", "tag2"],
  "status": "${desiredStatus || 'draft'}",
  "seo": { "title": "<=60 chars", "metaDescription": "<=155 chars", "robots": "index, follow" }
}`
    : moduleKey === 'slider'
    ? `{
  "title": "...",
  "subtitle": "...",
  "mediaType": "image",
  "mediaUrl": "${imageUrl || ''}",
  "ctaText": "Discover More",
  "ctaLink": "/contact",
  "order": 1,
  "status": "${desiredStatus === 'published' || desiredStatus === 'active' ? 'active' : 'inactive'}"
}`
    : moduleKey === 'page'
    ? `{
  "title": "...",
  "slug": "kebab-case-slug",
  "excerpt": "...",
  "featuredImage": "${imageUrl || ''}",
  "layout": "default",
  "status": "${desiredStatus || 'draft'}",
  "blocks": [{ "type": "hero", "title": "...", "content": "<p>...</p>", "buttonText": "Get Started", "buttonLink": "/contact" }],
  "seo": { "title": "<=60 chars", "metaDescription": "<=155 chars", "robots": "index, follow" }
}`
    : `{
  "title": "...",
  "slug": "kebab-case-slug",
  "shortDescription": "...",
  "content": "<h2>Overview</h2><p>Detailed service description...</p>",
  "featuredImage": "${imageUrl || ''}",
  "category": "${category || 'General'}",
  "ctaLabel": "Schedule Consultation",
  "ctaLink": "/contact",
  "status": "${desiredStatus || 'draft'}",
  "seo": { "title": "<=60 chars", "metaDescription": "<=155 chars", "robots": "index, follow" }
}`
}`;

  const result = await generateWithGemini({
    prompt,
    parts: inlineImage ? [inlineImage, { text: prompt }] : null,
    systemInstruction: aiSettings?.systemInstruction,
    model: aiSettings?.activeModel,
    responseMimeType: 'application/json',
    temperature: aiSettings?.temperature ?? 0.4,
    maxOutputTokens: aiSettings?.maxOutputTokens ?? 2048,
  });

  const cleaned = result.text.replace(/^```json\s*/i, '').replace(/\s*```$/i, '').trim();
  const parsed = JSON.parse(cleaned);

  const validated = await validateAndNormalizeDraft(moduleKey, parsed, {
    isUpdate: Boolean(existingRecord),
    targetId: existingRecord?._id || null,
    fallbackImageUrl: imageUrl,
  });

  return {
    draftData: validated.data,
    validationErrors: validated.errors,
    warnings: validated.warnings,
    beforeSnapshot: existingRecord,
    model: result.model,
    usedVision: Boolean(inlineImage),
  };
}

/**
 * Executes an approved draft write through validated Mongoose persistence and full audit logging.
 */
export async function executeApprovedDraft({ req, activityLog, editedPayload = null }) {
  if (!activityLog) {
    const err = new Error('AI task log entry not found.');
    err.status = 404;
    err.code = 'NOT_FOUND';
    throw err;
  }
  if (activityLog.approvalStatus !== 'pending' || activityLog.executionStatus !== 'pending') {
    const err = new Error(`Task is already '${activityLog.approvalStatus}' and cannot be re-executed.`);
    err.status = 409;
    err.code = 'INVALID_TASK_STATE';
    throw err;
  }

  const moduleKey = activityLog.targetModule;
  const def = MODULE_DEFINITIONS[moduleKey];
  if (!def) {
    const err = new Error(`Unsupported target module '${moduleKey}'.`);
    err.status = 400;
    err.code = 'INVALID_MODULE';
    throw err;
  }

  const isUpdate = Boolean(activityLog.targetRecordId);
  const permNeeded = isUpdate ? def.updatePerm : def.createPerm;
  if (!(await userHasPermission(req.user, permNeeded))) {
    const err = new Error(`Forbidden: missing permission '${permNeeded}'.`);
    err.status = 403;
    err.code = 'FORBIDDEN';
    throw err;
  }

  const candidatePayload = editedPayload || activityLog.proposedPayload || {};

  // Check publish permission explicitly when publishing live content
  const targetStatus = candidatePayload.status;
  if (['published', 'live', 'active'].includes(targetStatus) && moduleKey === 'page') {
    if (!(await userHasPermission(req.user, 'pages:publish'))) {
      const err = new Error('Forbidden: missing pages:publish permission to publish a page.');
      err.status = 403;
      err.code = 'FORBIDDEN_PUBLISH';
      throw err;
    }
  }

  const { data, errors } = await validateAndNormalizeDraft(moduleKey, candidatePayload, {
    isUpdate,
    targetId: activityLog.targetRecordId || null,
  });

  if (errors.length > 0) {
    const err = new Error(`Validation failed: ${errors.join(' ')}`);
    err.status = 400;
    err.code = 'VALIDATION_ERROR';
    throw err;
  }

  let savedDoc = null;
  let beforeSnapshot = activityLog.beforeSnapshot || null;

  if (moduleKey === 'project' || moduleKey === 'product') {
    // Ensure PortfolioCategory exists if valid or match cleanly
    const existingCat = await PortfolioCategory.findOne({ name: data.category }).lean();
    if (!existingCat && data.category) {
      await PortfolioCategory.create({
        name: data.category,
        slug: slugify(data.category),
        status: 'active',
        order: 99,
      }).catch(() => {});
    }
    if (isUpdate) {
      savedDoc = await PortfolioItem.findByIdAndUpdate(
        activityLog.targetRecordId,
        { $set: data },
        { new: true, runValidators: true }
      );
    } else {
      savedDoc = await PortfolioItem.create(data);
    }
  } else if (moduleKey === 'blog') {
    const wordCount = (data.body || '').replace(/<[^>]*>/g, '').split(/\s+/).filter(Boolean).length;
    const readingTimeMinutes = Math.max(1, Math.ceil(wordCount / 200));
    if (isUpdate) {
      savedDoc = await BlogPost.findByIdAndUpdate(
        activityLog.targetRecordId,
        { $set: { ...data, readingTimeMinutes } },
        { new: true, runValidators: true }
      );
    } else {
      savedDoc = await BlogPost.create({
        ...data,
        author: req.user._id,
        authorName: req.user.displayName || 'Editorial Team',
        readingTimeMinutes,
        publishDate: data.status === 'published' ? new Date() : null,
      });
    }
  } else if (moduleKey === 'slider') {
    if (isUpdate) {
      savedDoc = await Slider.findByIdAndUpdate(
        activityLog.targetRecordId,
        { $set: data },
        { new: true, runValidators: true }
      );
    } else {
      savedDoc = await Slider.create(data);
    }
  } else if (moduleKey === 'service') {
    if (isUpdate) {
      savedDoc = await Service.findByIdAndUpdate(
        activityLog.targetRecordId,
        { $set: data },
        { new: true, runValidators: true }
      );
    } else {
      savedDoc = await Service.create(data);
    }
  } else if (moduleKey === 'page') {
    if (isUpdate) {
      savedDoc = await Page.findByIdAndUpdate(
        activityLog.targetRecordId,
        { $set: data },
        { new: true, runValidators: true }
      );
    } else {
      savedDoc = await Page.create({ ...data, author: req.user._id });
    }
  }

  if (!savedDoc) {
    const err = new Error('Target record could not be created or found for update.');
    err.status = 404;
    err.code = 'WRITE_FAILED';
    throw err;
  }

  const afterSnapshot = savedDoc.toObject ? savedDoc.toObject() : savedDoc;

  activityLog.operation = isUpdate ? 'record_update' : 'record_create';
  activityLog.approvalStatus = 'approved';
  activityLog.approvedBy = req.user._id;
  activityLog.approvedAt = new Date();
  activityLog.executionStatus = 'completed';
  activityLog.targetRecordId = String(savedDoc._id);
  activityLog.beforeSnapshot = beforeSnapshot;
  activityLog.afterSnapshot = afterSnapshot;
  activityLog.proposedPayload = data;
  activityLog.resultSummary = `${isUpdate ? 'Updated' : 'Created'} ${moduleKey} '${savedDoc.title}' (ID: ${savedDoc._id})`;
  await activityLog.save();

  await recordAudit(req, {
    action: `ai.${moduleKey}.${isUpdate ? 'update' : 'create'}`,
    resourceType: def.model.modelName,
    resourceId: savedDoc._id,
    details: { title: savedDoc.title, aiTaskId: activityLog._id, status: savedDoc.status },
  });

  return { savedRecord: afterSnapshot, activityLog };
}
