import fs from 'fs';
import path from 'path';
import {
  generateWithGemini,
  getGeminiStatus,
  GeminiServiceError,
} from '../services/geminiService.js';
import { recordAudit } from '../services/auditService.js';
import { sanitizeRichHtml } from '../utils/htmlSanitizer.js';

const SYSTEM_INSTRUCTION = `You are a senior editorial and technical content assistant inside an enterprise Admin CRM.
Follow these rules strictly:
- Return clean, semantic HTML fragments using <p>, <h2>, <h3>, <ul>, <ol>, <li>, <strong>, <em>, <blockquote> when HTML is requested.
- Do NOT wrap output in markdown code fences like \`\`\`html or \`\`\`.
- Never include <script>, inline event handlers, or fabricated statistics/URLs.
- Keep language clear, accurate, and ready for immediate editorial review.`;

const ACTION_CONFIG = {
  improve: {
    scope: 'selection',
    buildPrompt: ({ text, title }) =>
      `Improve writing clarity, flow, and readability while preserving the original meaning and tone.\nArticle Title: ${title || 'Untitled'}\nText to improve:\n${text}\n\nReturn clean HTML.`,
  },
  grammar: {
    scope: 'selection',
    buildPrompt: ({ text }) =>
      `Fix grammar, spelling, punctuation, and awkward phrasing without changing the core meaning.\nText:\n${text}\n\nReturn clean HTML.`,
  },
  rewrite_tone: {
    scope: 'selection',
    buildPrompt: ({ text, tone, instruction }) =>
      `Rewrite the following text in a ${tone || 'Professional'} tone.${instruction ? ` Extra guidance: ${instruction}` : ''}\nText:\n${text}\n\nReturn clean HTML.`,
  },
  expand: {
    scope: 'selection',
    buildPrompt: ({ text, title, instruction }) =>
      `Expand this excerpt with concrete explanation and helpful depth while matching the article context (${title || 'CMS Article'}).${instruction ? ` Focus on: ${instruction}` : ''}\nExcerpt:\n${text}\n\nReturn clean HTML.`,
  },
  summarize: {
    scope: 'selection',
    buildPrompt: ({ text }) =>
      `Summarize the following text clearly and concisely.\nText:\n${text}\n\nReturn clean HTML.`,
  },
  bullets: {
    scope: 'selection',
    buildPrompt: ({ text }) =>
      `Convert the following text into a well-structured bulleted list (<ul><li>...</li></ul>) highlighting key takeaways.\nText:\n${text}\n\nReturn clean HTML.`,
  },
  headings: {
    scope: 'insert',
    buildPrompt: ({ text, title, instruction }) =>
      `Generate a clear, logical article heading outline using <h2> and <h3> tags with brief 1-sentence descriptions under each heading.\nTopic / Title: ${title || instruction || 'General Technology Article'}\nContext:\n${text || instruction || ''}\n\nReturn clean HTML.`,
  },
  intro: {
    scope: 'insert',
    buildPrompt: ({ text, title, instruction }) =>
      `Write an engaging 1-2 paragraph article introduction hooking the reader and stating the value.\nTitle: ${title || 'Untitled'}\nTopic/Context: ${instruction || text || ''}\n\nReturn clean HTML (<p> tags).`,
  },
  conclusion: {
    scope: 'insert',
    buildPrompt: ({ text, title, instruction }) =>
      `Write a concise, impactful article conclusion summarizing key takeaways with a subtle closing call-to-action.\nTitle: ${title || 'Untitled'}\nContext: ${text || instruction || ''}\n\nReturn clean HTML (<h2>Conclusion</h2> followed by <p> tags).`,
  },
  faq: {
    scope: 'insert',
    buildPrompt: ({ text, title, instruction }) =>
      `Generate 3 to 5 helpful Frequently Asked Questions and concise answers relevant to this article.\nTitle: ${title || 'Untitled'}\nContext: ${text || instruction || ''}\n\nReturn clean HTML starting with <h2>Frequently Asked Questions</h2> followed by <h3> questions and <p> answers.`,
  },
  full_draft: {
    scope: 'document',
    buildPrompt: ({ title, instruction, tone, text }) =>
      `Write a complete, well-structured editorial blog article in clean semantic HTML (<h2>, <h3>, <p>, <ul><li>, <strong>).\nTitle: ${title || 'Untitled'}\nTone: ${tone || 'Professional & Insightful'}\nInstructions/Topic: ${instruction || text || title}\n\nDo not include an <h1> title (rendered separately by page header). Return only clean HTML.`,
  },
  seo: {
    scope: 'metadata',
    responseMimeType: 'application/json',
    buildPrompt: ({ title, excerpt, text }) =>
      `Given this blog post, generate JSON with keys:
- "seoTitle": concise SEO title (max 60 characters)
- "metaDescription": compelling search description (max 155 characters)
- "excerpt": 1-2 sentence article summary
- "tags": array of 3-5 short topic tags

Title: ${title || 'Untitled'}
Current Excerpt: ${excerpt || ''}
Article Content:
${(text || '').slice(0, 4000)}`,
  },
  alt_text: {
    scope: 'alt_text',
    buildPrompt: ({ title, instruction, imageUrl }) =>
      `Generate a concise, accessible, SEO-friendly image alt text (under 125 characters, plain text only, no quotes) for an image in an article.\nArticle Title: ${title || 'Untitled'}\nImage context or URL hint: ${instruction || imageUrl || 'Article illustration'}`,
  },
};

function stripCodeFences(raw) {
  return String(raw || '')
    .replace(/^```(?:html|json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
}

function tryLoadLocalUploadAsInlinePart(imageUrl) {
  if (!imageUrl || typeof imageUrl !== 'string') return null;
  const uploadMatch = imageUrl.match(/\/uploads\/([a-zA-Z0-9._-]+)$/);
  if (!uploadMatch) return null;

  const uploadDir = path.resolve(process.cwd(), process.env.UPLOAD_DIR || 'uploads');
  const filePath = path.join(uploadDir, path.basename(uploadMatch[1]));
  if (!fs.existsSync(filePath)) return null;

  const ext = path.extname(filePath).toLowerCase();
  const mimeMap = {
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.png': 'image/png',
    '.webp': 'image/webp',
    '.gif': 'image/gif',
  };
  const mimeType = mimeMap[ext];
  if (!mimeType) return null;

  const stat = fs.statSync(filePath);
  if (stat.size > 4 * 1024 * 1024) return null; // Keep multimodal payload lightweight
  return {
    inlineData: {
      mimeType,
      data: fs.readFileSync(filePath).toString('base64'),
    },
  };
}

export async function getAiStatus(req, res) {
  res.status(200).json({
    success: true,
    data: getGeminiStatus(),
  });
}

export async function handleWritingAssist(req, res, next) {
  try {
    const { action, selectedText = '', fullHtml = '', title = '', excerpt = '', tone = 'Professional', instruction = '', imageUrl = '' } = req.body || {};

    const cfg = ACTION_CONFIG[action];
    if (!cfg) {
      return res.status(400).json({
        success: false,
        error: { code: 'INVALID_ACTION', message: `Unsupported AI writing action: '${action}'.` },
      });
    }

    const plainBody = String(fullHtml || '')
      .replace(/<[^>]+>/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    const targetText = selectedText.trim() || plainBody;

    if (['improve', 'grammar', 'rewrite_tone', 'expand', 'summarize', 'bullets'].includes(action) && !targetText) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'CONTENT_REQUIRED',
          message: 'Select text or enter article content before running this assistant action.',
        },
      });
    }

    if (action === 'full_draft' && !instruction.trim() && !title.trim()) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'PROMPT_REQUIRED',
          message: 'Provide a topic/instruction or article title to generate a draft.',
        },
      });
    }

    const promptText = cfg.buildPrompt({
      text: targetText,
      title,
      excerpt,
      tone,
      instruction,
      imageUrl,
    });

    let parts = null;
    if (action === 'alt_text' && imageUrl) {
      const imgPart = tryLoadLocalUploadAsInlinePart(imageUrl);
      if (imgPart) {
        parts = [imgPart, { text: promptText }];
      }
    }

    const result = await generateWithGemini({
      prompt: promptText,
      systemInstruction: SYSTEM_INSTRUCTION,
      responseMimeType: cfg.responseMimeType,
      parts,
      maxOutputTokens: action === 'full_draft' ? 4096 : 1800,
    });

    const rawText = stripCodeFences(result.text);

    let payload = {
      action,
      scope: cfg.scope,
      model: result.model,
    };

    if (action === 'seo') {
      try {
        const parsed = JSON.parse(rawText);
        payload.seoSuggestion = {
          seoTitle: String(parsed.seoTitle || '').slice(0, 60),
          metaDescription: String(parsed.metaDescription || '').slice(0, 160),
          excerpt: String(parsed.excerpt || ''),
          tags: Array.isArray(parsed.tags) ? parsed.tags.map(String) : [],
        };
      } catch {
        payload.suggestionText = rawText;
      }
    } else if (action === 'alt_text') {
      payload.suggestionText = rawText.replace(/^["']|["']$/g, '').slice(0, 140);
    } else {
      const sanitizedHtml = sanitizeRichHtml(rawText);
      payload.suggestionHtml = sanitizedHtml;
    }

    await recordAudit(req, {
      action: `ai.writing.${action}`,
      resourceType: 'BlogPost',
      details: {
        scope: cfg.scope,
        usedSelection: Boolean(selectedText.trim()),
        model: result.model,
      },
    });

    return res.status(200).json({ success: true, data: payload });
  } catch (error) {
    if (error instanceof GeminiServiceError) {
      return res.status(error.status).json({
        success: false,
        error: { code: error.code, message: error.message },
      });
    }
    return next(error);
  }
}
