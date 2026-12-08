import OpenAI from 'openai';
import { redactSecrets } from '../utils/textUtils.js';

const NON_CHAT_MODEL_PATTERN =
  /(whisper|orpheus|prompt-guard|safeguard|tts|dall-e|embedding|moderation|realtime|audio|transcribe|image)/i;

let cachedModels = null;
let cachedModelsAt = 0;
let cachedModelsKey = '';
const MODELS_CACHE_TTL_MS = 5 * 60 * 1000;

export const getDefaultModel = () => process.env.OPENAI_MODEL?.trim() || 'gpt-4o-mini';

export const getProviderBaseUrl = () =>
  process.env.OPENAI_BASE_URL?.trim() || 'https://api.openai.com/v1';

export const isAiConfigured = () => {
  const apiKey = process.env.OPENAI_API_KEY?.trim();
  return Boolean(apiKey && apiKey !== 'sk-your-openai-api-key-here');
};

export const getOpenAIClient = () => {
  const apiKey = process.env.OPENAI_API_KEY?.trim();
  if (!apiKey || apiKey === 'sk-your-openai-api-key-here') {
    const err = new Error(
      'AI API key is not configured on the server. Please set OPENAI_API_KEY in backend/.env.'
    );
    err.statusCode = 503;
    throw err;
  }

  const baseURL = process.env.OPENAI_BASE_URL?.trim();
  return new OpenAI({
    apiKey,
    ...(baseURL ? { baseURL } : {}),
  });
};

/**
 * Discover models actually supported by the active backend provider/config.
 * Limits frontend model selection strictly to real available models.
 */
export const getSupportedModels = async ({ forceRefresh = false } = {}) => {
  const defaultModel = getDefaultModel();

  // Explicit allowlist override if configured in environment
  const envAllowed = process.env.OPENAI_AVAILABLE_MODELS?.split(',')
    .map((m) => m.trim())
    .filter(Boolean);

  if (envAllowed && envAllowed.length > 0) {
    const unique = Array.from(new Set([defaultModel, ...envAllowed]));
    return {
      models: unique,
      defaultModel,
      apiConfigured: isAiConfigured(),
    };
  }

  if (!isAiConfigured()) {
    return {
      models: [defaultModel],
      defaultModel,
      apiConfigured: false,
    };
  }

  const cacheKey = `${getProviderBaseUrl()}::${defaultModel}`;
  if (
    !forceRefresh &&
    cachedModels &&
    cachedModelsKey === cacheKey &&
    Date.now() - cachedModelsAt < MODELS_CACHE_TTL_MS
  ) {
    return {
      models: cachedModels,
      defaultModel,
      apiConfigured: true,
    };
  }

  try {
    const openai = getOpenAIClient();
    const list = await openai.models.list();
    const ids = (list?.data || [])
      .map((m) => m.id)
      .filter((id) => typeof id === 'string' && !NON_CHAT_MODEL_PATTERN.test(id));

    // When using OpenAI directly, keep standard chat/reasoning families first
    const baseUrl = getProviderBaseUrl();
    const filtered = baseUrl.includes('api.openai.com')
      ? ids.filter((id) => /^(gpt-|o[1-9]|o\d|chatgpt-)/i.test(id))
      : ids;

    const finalModels = Array.from(
      new Set([defaultModel, ...(filtered.length > 0 ? filtered : ids)])
    ).slice(0, 25);

    cachedModels = finalModels;
    cachedModelsAt = Date.now();
    cachedModelsKey = cacheKey;

    return {
      models: finalModels,
      defaultModel,
      apiConfigured: true,
    };
  } catch {
    return {
      models: [defaultModel],
      defaultModel,
      apiConfigured: true,
    };
  }
};

/**
 * Resolve a requested model only if it is actually supported by backend config.
 */
export const resolveSupportedModel = async (requestedModel) => {
  const { models, defaultModel } = await getSupportedModels();
  if (!requestedModel || typeof requestedModel !== 'string') {
    return defaultModel;
  }
  const trimmed = requestedModel.trim();
  if (!trimmed) return defaultModel;
  if (!models.includes(trimmed)) {
    const err = new Error(
      `Model "${trimmed}" is not supported by the active backend configuration. Available models: ${models.join(', ')}`
    );
    err.statusCode = 400;
    throw err;
  }
  return trimmed;
};

/**
 * Map OpenAI SDK / API errors into safe, user-friendly HTTP responses.
 */
export const mapAiError = (error) => {
  if (error?.statusCode) {
    return { status: error.statusCode, message: redactSecrets(error.message) };
  }
  if (error?.name === 'AbortError') {
    return { status: 499, message: 'Response generation was stopped.' };
  }
  const status = error?.status || error?.response?.status;
  if (status === 401) {
    return {
      status: 502,
      message: 'AI service authentication failed. Please check the server API key in backend/.env.',
    };
  }
  if (status === 429) {
    if (error?.code === 'insufficient_quota') {
      return {
        status: 429,
        message:
          'AI API quota exceeded (no available credits). Check your provider billing dashboard.',
      };
    }
    return {
      status: 429,
      message: 'AI provider rate limit reached. Please wait a moment and try again.',
    };
  }
  if (status === 400 || status === 404) {
    if (process.env.NODE_ENV !== 'production' && error?.message) {
      return {
        status: 502,
        message: `AI configuration error (${status}): ${redactSecrets(error.message)}`,
      };
    }
    return {
      status: 502,
      message: 'Invalid AI model or request configuration on the server.',
    };
  }
  return {
    status: 502,
    message: 'Unable to reach AI service right now. Please try again.',
  };
};

/**
 * Run a non-streaming completion via the OpenAI Responses API.
 */
export const createResponseText = async ({ model, instructions, input }) => {
  const openai = getOpenAIClient();
  const response = await openai.responses.create({
    model,
    instructions,
    input,
  });
  return response.output_text?.trim() || '';
};

/**
 * Stream a completion via the OpenAI Responses API, emitting output text deltas.
 */
export const streamResponseText = async ({
  model,
  instructions,
  input,
  signal,
  onDelta,
}) => {
  const openai = getOpenAIClient();
  const stream = await openai.responses.create(
    {
      model,
      instructions,
      input,
      stream: true,
    },
    ...(signal ? [{ signal }] : [])
  );

  let fullText = '';
  for await (const event of stream) {
    if (signal?.aborted) break;
    if (event.type === 'response.output_text.delta' && event.delta) {
      fullText += event.delta;
      await onDelta?.(event.delta);
    }
  }
  return fullText.trim();
};

export const setupSSEHeaders = (res) => {
  res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');
  res.flushHeaders?.();
};

export const sendSSEEvent = (res, event, data) => {
  if (res.writableEnded) return;
  res.write(`event: ${event}\n`);
  res.write(`data: ${JSON.stringify(data)}\n\n`);
};

export const handleAiControllerError = (error, res, next) => {
  const mapped = mapAiError(error);
  if (res.headersSent) {
    sendSSEEvent(res, 'error', { message: mapped.message });
    return res.end();
  }
  if (
    error?.statusCode ||
    error?.status ||
    error?.response?.status ||
    error instanceof OpenAI.APIError
  ) {
    return res.status(mapped.status).json({
      success: false,
      message: mapped.message,
    });
  }
  return next(error);
};
