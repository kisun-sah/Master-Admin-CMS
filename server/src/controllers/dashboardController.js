import { Page } from '../models/Page.js';
import { BlogPost } from '../models/BlogPost.js';
import { Service } from '../models/Service.js';
import { ContactSubmission } from '../models/ContactSubmission.js';
import { Slider } from '../models/Slider.js';
import { MediaAsset } from '../models/MediaAsset.js';
import { Testimonial } from '../models/Testimonial.js';
import { AuditEvent } from '../models/AuditEvent.js';
import { JobVacancy } from '../models/JobVacancy.js';
import { JobApplication } from '../models/JobApplication.js';
import { GalleryAlbum } from '../models/GalleryAlbum.js';
import { GalleryImage } from '../models/GalleryImage.js';
import { PortfolioItem } from '../models/PortfolioItem.js';
import { AiActivityLog } from '../models/AiActivityLog.js';
import { FAQ } from '../models/FAQ.js';
import { Popup } from '../models/Popup.js';
import { getGeminiStatus } from '../services/geminiService.js';
import { searchRecords, userHasPermission } from '../services/crmToolsService.js';

function formatDayKey(date) {
  return date.toISOString().slice(0, 10);
}

export async function getDashboardStats(req, res, next) {
  try {
    const requestedDays = [7, 14, 30].includes(Number(req.query.days)) ? Number(req.query.days) : 14;
    const rangeStart = new Date();
    rangeStart.setHours(0, 0, 0, 0);
    rangeStart.setDate(rangeStart.getDate() - (requestedDays - 1));

    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

    const [
      totalPages,
      publishedPages,
      draftPages,
      totalBlogs,
      publishedBlogs,
      totalServices,
      activeServices,
      totalProjects,
      liveProjects,
      draftProjects,
      totalProducts,
      liveProducts,
      draftProducts,
      totalContacts,
      newContacts,
      activeSliders,
      totalMedia,
      totalTestimonials,
      totalVacancies,
      openVacancies,
      totalApplications,
      newApplications,
      totalAlbums,
      totalGalleryImages,
      pendingAiTasks,
      recentPages,
      recentBlogs,
      recentAuditLogs,
      recentAiLogs,
      recentActivityCount,
      auditSeriesRaw,
      aiSeriesRaw,
    ] = await Promise.all([
      Page.countDocuments({ isDeleted: false }),
      Page.countDocuments({ status: 'published', isDeleted: false }),
      Page.countDocuments({ status: 'draft', isDeleted: false }),
      BlogPost.countDocuments({ isDeleted: false }),
      BlogPost.countDocuments({ status: 'published', isDeleted: false }),
      Service.countDocuments({ isDeleted: false }),
      Service.countDocuments({ status: 'published', isDeleted: false }),
      PortfolioItem.countDocuments({ itemType: 'project' }),
      PortfolioItem.countDocuments({ itemType: 'project', status: { $in: ['live', 'published', 'completed'] } }),
      PortfolioItem.countDocuments({ itemType: 'project', status: 'draft' }),
      PortfolioItem.countDocuments({ itemType: 'product' }),
      PortfolioItem.countDocuments({ itemType: 'product', status: { $in: ['live', 'published', 'completed'] } }),
      PortfolioItem.countDocuments({ itemType: 'product', status: 'draft' }),
      ContactSubmission.countDocuments(),
      ContactSubmission.countDocuments({ status: 'new' }),
      Slider.countDocuments({ status: 'active' }),
      MediaAsset.countDocuments(),
      Testimonial.countDocuments({ status: 'published' }),
      JobVacancy.countDocuments({ isDeleted: false }),
      JobVacancy.countDocuments({ status: 'published', isDeleted: false }),
      JobApplication.countDocuments(),
      JobApplication.countDocuments({ status: 'new' }),
      GalleryAlbum.countDocuments({ isDeleted: false }),
      GalleryImage.countDocuments({ isDeleted: false }),
      AiActivityLog.countDocuments({ approvalStatus: 'pending' }),
      Page.find({ isDeleted: false }).sort({ updatedAt: -1 }).limit(5).select('title slug status updatedAt'),
      BlogPost.find({ isDeleted: false }).sort({ updatedAt: -1 }).limit(5).select('title slug status updatedAt category'),
      AuditEvent.find().sort({ createdAt: -1 }).limit(8).lean(),
      AiActivityLog.find().sort({ createdAt: -1 }).limit(6).select('operation targetModule promptSummary approvalStatus executionStatus createdAt modelUsed').lean(),
      AuditEvent.countDocuments({ createdAt: { $gte: sevenDaysAgo } }),
      AuditEvent.aggregate([
        { $match: { createdAt: { $gte: rangeStart } } },
        {
          $group: {
            _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
            count: { $sum: 1 },
          },
        },
      ]),
      AiActivityLog.aggregate([
        { $match: { createdAt: { $gte: rangeStart } } },
        {
          $group: {
            _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
            count: { $sum: 1 },
          },
        },
      ]),
    ]);

    const auditMap = new Map(auditSeriesRaw.map((d) => [d._id, d.count]));
    const aiMap = new Map(aiSeriesRaw.map((d) => [d._id, d.count]));
    const analyticsSeries = [];
    for (let i = 0; i < requestedDays; i++) {
      const d = new Date(rangeStart);
      d.setDate(rangeStart.getDate() + i);
      const key = formatDayKey(d);
      analyticsSeries.push({
        date: key,
        label: d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
        crmEvents: auditMap.get(key) || 0,
        aiActions: aiMap.get(key) || 0,
      });
    }

    const totalPublished = publishedPages + publishedBlogs + activeServices + liveProjects + liveProducts;
    const totalDrafts = draftPages + (totalBlogs - publishedBlogs) + (totalServices - activeServices) + draftProjects + draftProducts;

    const rawModuleCounts = [
      { key: 'projects', label: 'Projects', count: totalProjects, color: '#3B66D4', route: 'projects' },
      { key: 'products', label: 'Products', count: totalProducts, color: '#7C3AED', route: 'products' },
      { key: 'blogs', label: 'Blogs', count: totalBlogs, color: '#10B981', route: 'blogs' },
      { key: 'services', label: 'Services', count: totalServices, color: '#F59E0B', route: 'services' },
      { key: 'pages', label: 'Pages', count: totalPages, color: '#06B6D4', route: 'pages' },
      { key: 'media', label: 'Media', count: totalMedia, color: '#64748B', route: 'media' },
    ];
    const grandTotalModules = rawModuleCounts.reduce((acc, m) => acc + m.count, 0) || 1;
    const topModules = rawModuleCounts.map((m) => ({
      ...m,
      percentage: Math.round((m.count / grandTotalModules) * 100),
    }));

    const geminiStatus = getGeminiStatus();
    const notifications = [];
    if (pendingAiTasks > 0) {
      notifications.push({
        id: 'pending-ai',
        title: `${pendingAiTasks} AI draft${pendingAiTasks > 1 ? 's' : ''} awaiting approval`,
        route: 'ai-activity',
        severity: 'info',
      });
    }
    if (newContacts > 0) {
      notifications.push({
        id: 'new-contacts',
        title: `${newContacts} new contact inquir${newContacts > 1 ? 'ies' : 'y'}`,
        route: 'contacts',
        severity: 'warning',
      });
    }
    if (newApplications > 0) {
      notifications.push({
        id: 'new-apps',
        title: `${newApplications} new job application${newApplications > 1 ? 's' : ''}`,
        route: 'jobapplications',
        severity: 'success',
      });
    }
    if (!geminiStatus.configured) {
      notifications.push({
        id: 'gemini-config',
        title: 'Gemini API key requires server configuration',
        route: 'ai-settings',
        severity: 'danger',
      });
    }

    res.status(200).json({
      success: true,
      data: {
        summary: {
          pages: { total: totalPages, published: publishedPages, draft: draftPages },
          blogs: { total: totalBlogs, published: publishedBlogs, draft: totalBlogs - publishedBlogs },
          services: { total: totalServices, active: activeServices, draft: totalServices - activeServices },
          projects: { total: totalProjects, published: liveProjects, draft: draftProjects },
          products: { total: totalProducts, published: liveProducts, draft: draftProducts },
          overallContent: { published: totalPublished, draft: totalDrafts },
          contacts: { total: totalContacts, new: newContacts },
          sliders: { active: activeSliders },
          media: { total: totalMedia },
          testimonials: { total: totalTestimonials },
          careers: { total: totalVacancies, open: openVacancies },
          applications: { total: totalApplications, new: newApplications },
          gallery: { albums: totalAlbums, images: totalGalleryImages },
          pendingAiTasks,
          recentActivityEvents: recentActivityCount,
        },
        geminiStatus,
        analyticsSeries,
        topModules,
        totalRecordsCount: grandTotalModules,
        notifications,
        recentContent: {
          pages: recentPages,
          blogs: recentBlogs,
        },
        recentAuditLogs,
        recentAiLogs,
      },
    });
  } catch (error) {
    next(error);
  }
}

export async function globalCrmSearch(req, res, next) {
  try {
    const q = String(req.query.q || '').trim().slice(0, 120);
    if (!q) {
      return res.status(200).json({ success: true, data: [] });
    }

    const coreMatches = await searchRecords(req.user, q, 'all');
    const mapped = coreMatches.map((item) => {
      const moduleRouteMap = {
        project: 'projects',
        product: 'products',
        blog: 'blogs',
        service: 'services',
        page: 'pages',
        slider: 'sliders',
        media: 'media',
      };
      return {
        id: item._id,
        moduleKey: item.module,
        title: item.title || item.originalName || 'Untitled',
        subtitle: item.category || item.slug || item.module,
        status: item.status || 'active',
        routeKey: moduleRouteMap[item.module] || 'dashboard',
        editRouteKey:
          ['project', 'product', 'blog', 'service', 'page', 'slider'].includes(item.module)
            ? `${item.module}s/edit/${item._id}`
            : null,
      };
    });

    const regex = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    const [canFaqs, canPopups] = await Promise.all([
      userHasPermission(req.user, 'faqs:read'),
      userHasPermission(req.user, 'popups:read'),
    ]);

    if (canFaqs) {
      const faqs = await FAQ.find({ question: regex }).limit(4).select('question category status').lean();
      faqs.forEach((f) =>
        mapped.push({
          id: f._id,
          moduleKey: 'faq',
          title: f.question,
          subtitle: f.category || 'FAQ',
          status: f.status || 'published',
          routeKey: 'faqs',
        })
      );
    }

    if (canPopups) {
      const popups = await Popup.find({ title: regex }).limit(4).select('title status').lean();
      popups.forEach((p) =>
        mapped.push({
          id: p._id,
          moduleKey: 'popup',
          title: p.title,
          subtitle: 'Popup',
          status: p.status || 'active',
          routeKey: 'popups',
        })
      );
    }

    res.status(200).json({ success: true, data: mapped.slice(0, 20) });
  } catch (error) {
    next(error);
  }
}
