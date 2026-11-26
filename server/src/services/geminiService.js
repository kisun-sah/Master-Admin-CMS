import { GoogleGenAI } from '@google/genai';

const DEFAULT_MODEL = 'gemini-flash-latest';
const SUPPORTED_MODELS = [
  'gemini-flash-latest',
  'gemini-flash-lite-latest',
  'gemini-pro-latest',
  'gemini-3-flash-preview',
  'gemini-2.5-flash-lite',
];

export class GeminiServiceError extends Error {
  constructor(message, { status = 500, code = 'AI_SERVICE_ERROR' } = {}) {
    super(message);
    this.name = 'GeminiServiceError';
    this.status = status;
    this.code = code;
  }
}

export function isGeminiConfigured() {
  const key = (process.env.GEMINI_API_KEY || '').trim();
  if (!key) return false;
  if (/^(your_|placeholder|changeme|example)/i.test(key)) return false;
  return true;
}

export function getActiveGeminiModel(requestedModel) {
  const configured = (process.env.GEMINI_MODEL || DEFAULT_MODEL).trim();
  if (requestedModel && SUPPORTED_MODELS.includes(requestedModel)) {
    return requestedModel;
  }
  return configured || DEFAULT_MODEL;
}

export function getGeminiStatus() {
  return {
    configured: isGeminiConfigured(),
    defaultModel: getActiveGeminiModel(),
    supportedModels: SUPPORTED_MODELS,
  };
}

function getClient() {
  if (!isGeminiConfigured()) {
    throw new GeminiServiceError(
      'Gemini API key is not configured on the server. Add GEMINI_API_KEY to server/.env.',
      { status: 503, code: 'AI_NOT_CONFIGURED' }
    );
  }
  return new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY.trim(),
    httpOptions: { apiVersion: 'v1beta' },
  });
}

/**
 * Generates text or structured JSON using the server-side Gemini client.
 * Secrets never leave the backend, and errors are normalized without exposing keys.
 */
export async function generateWithGemini({
  prompt,
  systemInstruction = '',
  model,
  temperature = 0.6,
  maxOutputTokens = 2048,
  responseMimeType,
  parts,
}) {
  const client = getClient();
  const targetModel = getActiveGeminiModel(model);

  const contents = parts && parts.length > 0 ? parts : prompt;
  if (!contents) {
    throw new GeminiServiceError('Prompt content is required.', {
      status: 400,
      code: 'VALIDATION_ERROR',
    });
  }

  const config = {
    temperature,
    maxOutputTokens,
  };
  if (systemInstruction) {
    config.systemInstruction = systemInstruction;
  }
  if (responseMimeType) {
    config.responseMimeType = responseMimeType;
  }

  const attemptCall = async (mdl) => {
    return client.models.generateContent({
      model: mdl,
      contents,
      config,
    });
  };

  try {
    let usedModel = targetModel;
    let response;
    try {
      response = await attemptCall(usedModel);
    } catch (firstErr) {
      const firstStatus = Number(firstErr?.status) || 0;
      const msg = String(firstErr?.message || '');
      // Retry once on transient 503 overload with gemini-flash-lite-latest fallback if different
      if (firstStatus === 503 || msg.includes('"code":503') || msg.includes('UNAVAILABLE')) {
        const fallbackModel = usedModel === 'gemini-flash-latest' ? 'gemini-flash-lite-latest' : 'gemini-flash-latest';
        usedModel = fallbackModel;
        response = await attemptCall(usedModel);
      } else {
        throw firstErr;
      }
    }

    const text = (response?.text || '').trim();
    if (!text) {
      throw new GeminiServiceError('Gemini returned an empty response.', {
        status: 502,
        code: 'AI_EMPTY_RESPONSE',
      });
    }

    return {
      text,
      model: usedModel,
      usage: response?.usageMetadata || null,
    };
  } catch (err) {
    if (err instanceof GeminiServiceError) throw err;

    const status = Number(err?.status) || (err?.code === 429 ? 429 : 502);
    const rawMsg = String(err?.message || 'Gemini request failed.');
    // Scrub any accidental key substring before returning error message
    const safeMsg = rawMsg
      .replace(/AIza[0-9A-Za-z_-]{20,}/g, '[REDACTED]')
      .replace(/AQ\.[0-9A-Za-z._-]{20,}/g, '[REDACTED]');

    throw new GeminiServiceError(safeMsg, {
      status: status >= 400 && status < 600 ? status : 502,
      code: status === 429 ? 'AI_RATE_LIMITED' : 'AI_UPSTREAM_ERROR',
    });
  }
}

export async function testGeminiConnection(model) {
  const startedAt = Date.now();
  const result = await generateWithGemini({
    prompt: 'Respond with exactly the two letters: OK',
    model,
    temperature: 0,
    maxOutputTokens: 16,
  });
  return {
    connected: true,
    model: result.model,
    latencyMs: Date.now() - startedAt,
    reply: result.text,
  };
}
