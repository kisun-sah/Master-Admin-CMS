import fs from 'fs';
import path from 'path';
import { Role } from '../models/Role.js';
import { PortfolioItem } from '../models/PortfolioItem.js';
import { PortfolioCategory } from '../models/PortfolioCategory.js';
import { Technology } from '../models/Technology.js';
import { BlogPost } from '../models/BlogPost.js';
import { Page } from '../models/Page.js';
import { Service } from '../models/Service.js';
import { Slider } from '../models/Slider.js';
import { Popup } from '../models/Popup.js';
import { FAQ } from '../models/FAQ.js';
import { GalleryAlbum } from '../models/GalleryAlbum.js';
import { Testimonial } from '../models/Testimonial.js';
import { TeamMember } from '../models/TeamMember.js';
import { Partner } from '../models/Partner.js';
import { NavigationMenu } from '../models/NavigationMenu.js';
import { JobVacancy } from '../models/JobVacancy.js';
import { MediaAsset } from '../models/MediaAsset.js';
import { generateWithGemini } from './geminiService.js';

/**
 * Checks RBAC permissions for an authenticated user without bypassing Role policies.
 */
export async function userHasPermission(user, requiredPerm) {
  if (!user) return false;
  if (user.role === 'superadmin' || user.role === 'admin') return true;
  if (!requiredPerm) return true;

  const role = await Role.findOne({ key: user.role }).lean();
  if (!role || !Array.isArray(role.permissions)) return false;
  return role.permissions.includes('*') || role.permissions.includes(requiredPerm);
}

export const MODULE_DEFINITIONS = {
  project: {
    label: 'Projects',
    model: PortfolioItem,
    baseFilter: { itemType: 'project' },
    readPerm: 'services:read',
    createPerm: 'services:create',
    updatePerm: 'services:update',
    deletePerm: 'services:delete',
    selectFields: 'title slug itemType category subcategory status isFeatured featuredImage updatedAt',
    requiredFields: ['title', 'category'],
    schemaFields: ['title', 'slug', 'category', 'subcategory', 'shortDescription', 'fullDescription', 'featuredImage', 'status', 'isFeatured', 'projectLinks', 'features', 'technicalDetails', 'seo'],
  },
  product: {
    label: 'Products',
    model: PortfolioItem,
    baseFilter: { itemType: 'product' },
    readPerm: 'services:read',
    createPerm: 'services:create',
    updatePerm: 'services:update',
    deletePerm: 'services:delete',
    selectFields: 'title slug itemType category subcategory status isFeatured featuredImage updatedAt',
    requiredFields: ['title', 'category'],
    schemaFields: ['title', 'slug', 'category', 'subcategory', 'shortDescription', 'fullDescription', 'featuredImage', 'status', 'isFeatured', 'projectLinks', 'features', 'technicalDetails', 'seo'],
  },
  blog: {
    label: 'Blogs & Articles',
    model: BlogPost,
    baseFilter: { isDeleted: false },
    readPerm: 'blogs:read',
    createPerm: 'blogs:create',
    updatePerm: 'blogs:update',
    deletePerm: 'blogs:delete',
    selectFields: 'title slug excerpt category tags status featured featuredImage publishDate updatedAt seo',
    requiredFields: ['title'],
    schemaFields: ['title', 'slug', 'excerpt', 'body', 'featuredImage', 'category', 'tags', 'status', 'featured', 'seo'],
  },
  slider: {
    label: 'Sliders & Banners',
    model: Slider,
    baseFilter: {},
    readPerm: 'sliders:read',
    createPerm: 'sliders:manage',
    updatePerm: 'sliders:manage',
    deletePerm: 'sliders:manage',
    selectFields: 'title subtitle mediaType mediaUrl ctaText ctaLink order status updatedAt',
    requiredFields: ['title', 'mediaUrl'],
    schemaFields: ['title', 'subtitle', 'mediaType', 'mediaUrl', 'mobileMediaUrl', 'ctaText', 'ctaLink', 'order', 'status'],
  },
  popup: {
    label: 'Popups & Alerts',
    model: Popup,
    baseFilter: {},
    readPerm: 'popups:read',
    createPerm: 'popups:manage',
    updatePerm: 'popups:manage',
    deletePerm: 'popups:manage',
    selectFields: 'title content mediaUrl ctaText ctaLink frequency status updatedAt',
    requiredFields: ['title'],
    schemaFields: ['title', 'content', 'mediaUrl', 'ctaText', 'ctaLink', 'frequency', 'status'],
  },
  faq: {
    label: 'FAQs',
    model: FAQ,
    baseFilter: {},
    readPerm: 'faqs:read',
    createPerm: 'faqs:manage',
    updatePerm: 'faqs:manage',
    deletePerm: 'faqs:manage',
    selectFields: 'question answer category order status updatedAt',
    requiredFields: ['question', 'answer'],
    schemaFields: ['question', 'answer', 'category', 'order', 'status'],
  },
  gallery: {
    label: 'Organization Gallery',
    model: GalleryAlbum,
    baseFilter: { isDeleted: false },
    readPerm: 'gallery:read',
    createPerm: 'gallery:manage',
    updatePerm: 'gallery:manage',
    deletePerm: 'gallery:manage',
    selectFields: 'title slug description coverImage category eventDate imageCount status updatedAt seo',
    requiredFields: ['title'],
    schemaFields: ['title', 'slug', 'description', 'coverImage', 'category', 'eventDate', 'displayOrder', 'status', 'seo'],
  },
  testimonial: {
    label: 'Testimonials',
    model: Testimonial,
    baseFilter: {},
    readPerm: 'testimonials:read',
    createPerm: 'testimonials:manage',
    updatePerm: 'testimonials:manage',
    deletePerm: 'testimonials:manage',
    selectFields: 'clientName clientRole company avatar rating quote status featured updatedAt',
    requiredFields: ['clientName', 'quote'],
    schemaFields: ['clientName', 'clientRole', 'company', 'avatar', 'rating', 'quote', 'order', 'status', 'featured'],
  },
  team: {
    label: 'Team Members',
    model: TeamMember,
    baseFilter: {},
    readPerm: 'team:read',
    createPerm: 'team:manage',
    updatePerm: 'team:manage',
    deletePerm: 'team:manage',
    selectFields: 'name designation bio portrait order status updatedAt',
    requiredFields: ['name', 'designation'],
    schemaFields: ['name', 'designation', 'bio', 'portrait', 'order', 'status'],
  },
  partner: {
    label: 'Partners',
    model: Partner,
    baseFilter: {},
    readPerm: 'partners:read',
    createPerm: 'partners:manage',
    updatePerm: 'partners:manage',
    deletePerm: 'partners:manage',
    selectFields: 'name logo websiteUrl altText order status updatedAt',
    requiredFields: ['name', 'logo'],
    schemaFields: ['name', 'logo', 'websiteUrl', 'altText', 'order', 'status'],
  },
  navigation: {
    label: 'Navigation Menus',
    model: NavigationMenu,
    baseFilter: {},
    readPerm: 'menus:read',
    createPerm: 'menus:manage',
    updatePerm: 'menus:manage',
    deletePerm: 'menus:manage',
    selectFields: 'location title items updatedAt',
    requiredFields: ['location', 'title'],
    schemaFields: ['location', 'title', 'items'],
  },
  career: {
    label: 'Jobs & Careers',
    model: JobVacancy,
    baseFilter: { isDeleted: false },
    readPerm: 'careers:read',
    createPerm: 'careers:manage',
    updatePerm: 'careers:manage',
    deletePerm: 'careers:manage',
    selectFields: 'title slug department employmentType location workMode openings status updatedAt seo',
    requiredFields: ['title', 'shortDescription', 'description'],
    schemaFields: ['title', 'slug', 'department', 'employmentType', 'location', 'workMode', 'shortDescription', 'description', 'responsibilities', 'requirements', 'status', 'seo'],
  },
  page: {
    label: 'Pages & Blocks',
    model: Page,
    baseFilter: { isDeleted: false },
    readPerm: 'pages:read',
    createPerm: 'pages:create',
    updatePerm: 'pages:update',
    publishPerm: 'pages:publish',
    deletePerm: 'pages:delete',
    selectFields: 'title slug excerpt status layout placement order updatedAt seo',
    requiredFields: ['title'],
    schemaFields: ['title', 'slug', 'excerpt', 'featuredImage', 'blocks', 'status', 'layout', 'placement', 'seo'],
  },
  service: {
    label: 'Services',
    model: Service,
    baseFilter: { isDeleted: false },
    readPerm: 'services:read',
    createPerm: 'services:create',
    updatePerm: 'services:update',
    deletePerm: 'services:delete',
    selectFields: 'title slug shortDescription category status featured featuredImage order updatedAt seo',
    requiredFields: ['title'],
    schemaFields: ['title', 'slug', 'shortDescription', 'content', 'featuredImage', 'category', 'status', 'featured', 'ctaLabel', 'ctaLink', 'seo'],
  },
  media: {
    label: 'Media Library',
    model: MediaAsset,
    baseFilter: {},
    readPerm: 'media:read',
    createPerm: 'media:create',
    updatePerm: 'media:create',
    deletePerm: 'media:delete',
    selectFields: 'filename originalName url mimeType mediaType size altText caption createdAt',
    requiredFields: ['url'],
    schemaFields: ['altText', 'caption'],
  },
};

function assertValidModule(moduleKey) {
  const def = MODULE_DEFINITIONS[moduleKey];
  if (!def) {
    const err = new Error(`Unsupported CRM module: '${moduleKey}'.`);
    err.status = 400;
    err.code = 'INVALID_MODULE';
    throw err;
  }
  return def;
}

/**
 * Authorized read-only CRM overview across all permitted modules + metadata gaps.
 */
export async function getCrmOverview(user) {
  const overview = {
    modules: {},
    metadataGaps: {},
    permittedModules: [],
  };

  const checks = await Promise.all(
    Object.entries(MODULE_DEFINITIONS).map(async ([key, def]) => ({
      key,
      def,
      allowed: await userHasPermission(user, def.readPerm),
    }))
  );

  for (const { key, def, allowed } of checks) {
    if (!allowed) continue;
    overview.permittedModules.push(key);

    if (key === 'media') {
      const [total, images, videos, missingAlt] = await Promise.all([
        MediaAsset.countDocuments({}),
        MediaAsset.countDocuments({ mediaType: 'image' }),
        MediaAsset.countDocuments({ mediaType: 'video' }),
        MediaAsset.countDocuments({ mediaType: 'image', $or: [{ altText: '' }, { altText: { $exists: false } }] }),
      ]);
      overview.modules.media = { total, images, videos };
      overview.metadataGaps.mediaMissingAlt = missingAlt;
      continue;
    }

    if (key === 'project' || key === 'product') {
      const [total, live, draft] = await Promise.all([
        PortfolioItem.countDocuments(def.baseFilter),
        PortfolioItem.countDocuments({ ...def.baseFilter, status: { $in: ['live', 'published', 'completed'] } }),
        PortfolioItem.countDocuments({ ...def.baseFilter, status: 'draft' }),
      ]);
      overview.modules[key] = { total, published: live, draft };
      continue;
    }

    if (key === 'slider' || key === 'popup' || key === 'team' || key === 'partner') {
      const [total, active, inactive] = await Promise.all([
        def.model.countDocuments(def.baseFilter),
        def.model.countDocuments({ ...def.baseFilter, status: 'active' }),
        def.model.countDocuments({ ...def.baseFilter, status: 'inactive' }),
      ]);
      overview.modules[key] = { total, published: active, draft: inactive };
      continue;
    }

    if (key === 'navigation') {
      const total = await def.model.countDocuments(def.baseFilter);
      overview.modules[key] = { total, published: total, draft: 0 };
      continue;
    }

    const hasSeo = ['page', 'blog', 'service', 'gallery', 'career'].includes(key);
    const [total, published, draft, missingSeo] = await Promise.all([
      def.model.countDocuments(def.baseFilter),
      def.model.countDocuments({ ...def.baseFilter, status: 'published' }),
      def.model.countDocuments({ ...def.baseFilter, status: 'draft' }),
      hasSeo
        ? def.model.countDocuments({
            ...def.baseFilter,
            $or: [{ 'seo.metaDescription': '' }, { 'seo.metaDescription': { $exists: false } }],
          })
        : Promise.resolve(0),
    ]);

    overview.modules[key] = { total, published, draft };
    if (hasSeo) {
      overview.metadataGaps[`${key}MissingSeoDescription`] = missingSeo;
    }
  }

  return overview;
}

export async function getModuleList(user, moduleKey, { status, search, limit = 15 } = {}) {
  const def = assertValidModule(moduleKey);
  if (!(await userHasPermission(user, def.readPerm))) {
    const err = new Error(`Forbidden: missing permission '${def.readPerm}'.`);
    err.status = 403;
    err.code = 'FORBIDDEN';
    throw err;
  }

  const filter = { ...def.baseFilter };
  if (status && status !== 'all') filter.status = status;
  if (search) {
    const regex = new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [
      { title: regex },
      { name: regex },
      { clientName: regex },
      { question: regex },
      { originalName: regex },
      { slug: regex },
      { category: regex },
    ];
  }

  const safeLimit = Math.min(50, Math.max(1, Number(limit) || 15));
  const records = await def.model
    .find(filter)
    .select(def.selectFields)
    .sort({ updatedAt: -1, createdAt: -1 })
    .limit(safeLimit)
    .lean();

  return records;
}

export async function getModuleSchema(user, moduleKey) {
  const def = assertValidModule(moduleKey);
  if (!(await userHasPermission(user, def.readPerm))) {
    const err = new Error(`Forbidden: missing permission '${def.readPerm}'.`);
    err.status = 403;
    err.code = 'FORBIDDEN';
    throw err;
  }

  const referenceData = {};
  if (moduleKey === 'project' || moduleKey === 'product') {
    const [categories, technologies] = await Promise.all([
      PortfolioCategory.find({ status: 'active' }).select('name slug').sort({ order: 1 }).lean(),
      Technology.find({ status: 'active' }).select('name slug category').sort({ order: 1 }).lean(),
    ]);
    referenceData.categories = categories.map((c) => c.name);
    referenceData.technologies = technologies.map((t) => t.name);
  } else if (moduleKey === 'blog') {
    referenceData.categories = await BlogPost.distinct('category', { isDeleted: false });
  } else if (moduleKey === 'service') {
    referenceData.categories = await Service.distinct('category', { isDeleted: false });
  }

  return {
    module: moduleKey,
    label: def.label,
    requiredFields: def.requiredFields,
    fields: def.schemaFields,
    referenceData,
  };
}

export async function getModuleStatistics(user, moduleKey) {
  const def = assertValidModule(moduleKey);
  if (!(await userHasPermission(user, def.readPerm))) {
    const err = new Error(`Forbidden: missing permission '${def.readPerm}'.`);
    err.status = 403;
    err.code = 'FORBIDDEN';
    throw err;
  }

  const [total, recent] = await Promise.all([
    def.model.countDocuments(def.baseFilter),
    def.model.find(def.baseFilter).select(def.selectFields).sort({ updatedAt: -1 }).limit(5).lean(),
  ]);

  let statusBreakdown = [];
  if (def.model.schema.path('status')) {
    statusBreakdown = await def.model.aggregate([
      { $match: def.baseFilter },
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]);
  }

  return { module: moduleKey, total, statusBreakdown, recent };
}

export async function searchRecords(user, query, moduleKey = 'all') {
  const term = String(query || '').trim();
  if (!term) return [];
  const keys = moduleKey !== 'all' && MODULE_DEFINITIONS[moduleKey] ? [moduleKey] : Object.keys(MODULE_DEFINITIONS);

  const results = [];
  for (const key of keys) {
    const def = MODULE_DEFINITIONS[key];
    if (!(await userHasPermission(user, def.readPerm))) continue;
    const rows = await getModuleList(user, key, { search: term, limit: 8 });
    for (const r of rows) {
      results.push({ module: key, ...r });
    }
  }
  return results;
}

export async function getRecordDetails(user, moduleKey, recordId) {
  const def = assertValidModule(moduleKey);
  if (!(await userHasPermission(user, def.readPerm))) {
    const err = new Error(`Forbidden: missing permission '${def.readPerm}'.`);
    err.status = 403;
    err.code = 'FORBIDDEN';
    throw err;
  }

  const doc = await def.model.findOne({ _id: recordId, ...def.baseFilter }).lean();
  if (!doc) {
    const err = new Error(`${def.label} record not found.`);
    err.status = 404;
    err.code = 'NOT_FOUND';
    throw err;
  }
  return doc;
}

export async function getMediaLibrary(user, { type = 'all', search = '', limit = 24 } = {}) {
  if (!(await userHasPermission(user, 'media:read'))) {
    const err = new Error('Forbidden: missing permission media:read.');
    err.status = 403;
    err.code = 'FORBIDDEN';
    throw err;
  }

  const filter = {};
  if (type && type !== 'all') filter.mediaType = type;
  if (search) {
    const regex = new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [{ originalName: regex }, { altText: regex }, { caption: regex }];
  }

  return MediaAsset.find(filter)
    .sort({ createdAt: -1 })
    .limit(Math.min(50, Math.max(1, Number(limit) || 24)))
    .lean();
}

export function loadLocalImageAsInlineData(assetUrlOrStorageKey) {
  if (!assetUrlOrStorageKey) return null;
  let candidatePath = null;

  if (fs.existsSync(assetUrlOrStorageKey) && fs.statSync(assetUrlOrStorageKey).isFile()) {
    candidatePath = assetUrlOrStorageKey;
  } else {
    const match = String(assetUrlOrStorageKey).match(/\/uploads\/([a-zA-Z0-9._-]+)$/);
    if (match) {
      const uploadDir = path.resolve(process.cwd(), process.env.UPLOAD_DIR || 'uploads');
      const p = path.join(uploadDir, path.basename(match[1]));
      if (fs.existsSync(p)) candidatePath = p;
    }
  }

  if (!candidatePath) return null;
  const ext = path.extname(candidatePath).toLowerCase();
  const mimeMap = {
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.png': 'image/png',
    '.webp': 'image/webp',
    '.gif': 'image/gif',
  };
  const mimeType = mimeMap[ext];
  if (!mimeType) return null;

  const stat = fs.statSync(candidatePath);
  if (stat.size > 5 * 1024 * 1024) return null;
  return {
    inlineData: {
      mimeType,
      data: fs.readFileSync(candidatePath).toString('base64'),
    },
  };
}

export async function inspectUploadedMedia(user, { mediaId, contextHint = '' }) {
  if (!(await userHasPermission(user, 'media:read'))) {
    const err = new Error('Forbidden: missing permission media:read.');
    err.status = 403;
    err.code = 'FORBIDDEN';
    throw err;
  }

  const asset = await MediaAsset.findById(mediaId).lean();
  if (!asset) {
    const err = new Error('Media asset not found.');
    err.status = 404;
    err.code = 'NOT_FOUND';
    throw err;
  }

  const inlinePart = loadLocalImageAsInlineData(asset.storageKey) || loadLocalImageAsInlineData(asset.url);
  const prompt = `Analyze this CRM media asset and suggest clean, accurate metadata in JSON format with keys:
- "suggestedTitle": short descriptive title (3-8 words)
- "suggestedDescription": 1-2 sentence description suitable for CMS showcase
- "suggestedCategory": concise category (e.g. "Web & SaaS", "E-commerce", "Water & Plumbing", "Construction", "Team & Events", "Marketing Banner")
- "suggestedAltText": accessible alt text under 125 characters
- "tags": array of 3-5 lowercase topic tags
- "recommendedModule": one of "project", "product", "blog", "slider", "service", "gallery"

Existing filename: ${asset.originalName}
Existing alt text: ${asset.altText || '(none)'}
User context hint: ${contextHint || '(none)'}`;

  const result = await generateWithGemini({
    prompt,
    parts: inlinePart ? [inlinePart, { text: prompt }] : null,
    responseMimeType: 'application/json',
    temperature: 0.3,
    maxOutputTokens: 800,
  });

  let parsed = {};
  try {
    const clean = result.text.replace(/^```json\s*/i, '').replace(/\s*```$/i, '').trim();
    parsed = JSON.parse(clean);
  } catch {
    parsed = {
      suggestedTitle: asset.originalName,
      suggestedDescription: result.text,
      suggestedCategory: 'General',
      suggestedAltText: asset.altText || asset.originalName,
      tags: [],
      recommendedModule: 'project',
    };
  }

  return {
    asset,
    analysis: {
      suggestedTitle: String(parsed.suggestedTitle || asset.originalName),
      suggestedDescription: String(parsed.suggestedDescription || ''),
      suggestedCategory: String(parsed.suggestedCategory || 'General'),
      suggestedAltText: String(parsed.suggestedAltText || '').slice(0, 140),
      tags: Array.isArray(parsed.tags) ? parsed.tags.map(String) : [],
      recommendedModule: String(parsed.recommendedModule || 'project'),
      usedVision: Boolean(inlinePart),
      model: result.model,
    },
  };
}
