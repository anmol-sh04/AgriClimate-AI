import axios from 'axios';

export class AiProviderError extends Error {
  constructor(message, { code = 'AI_PROVIDER_ERROR', statusCode = 502, provider = 'unknown', retryable = false } = {}) {
    super(message);
    this.name = 'AiProviderError';
    this.code = code;
    this.statusCode = statusCode;
    this.provider = provider;
    this.retryable = retryable;
  }
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function getTimeoutMs() {
  const parsed = Number(process.env.AI_TIMEOUT_MS);
  return Number.isFinite(parsed) && parsed >= 2000 ? parsed : 20000;
}

function getMaxRetries() {
  const parsed = Number(process.env.AI_MAX_RETRIES);
  return Number.isFinite(parsed) && parsed >= 0 && parsed <= 5 ? parsed : 2;
}

function parseRetryAfterMs(headers) {
  const raw = headers?.['retry-after'];
  if (!raw) return null;
  const seconds = Number(raw);
  if (Number.isFinite(seconds) && seconds > 0) {
    return Math.min(seconds * 1000, 10000);
  }
  return null;
}

/**
 * Shared OpenAI-compatible Chat Completions caller with timeout, rate-limit handling,
 * exponential backoff retries, and safe logging (never logs API keys or auth headers).
 */
export async function callChatCompletions({
  providerName,
  endpoint,
  apiKey,
  model,
  messages,
  temperature = 0.2,
  responseFormat = { type: 'json_object' },
}) {
  if (!apiKey || !String(apiKey).trim()) {
    throw new AiProviderError(
      `${providerName} API key is not configured on the backend. Set the required environment variable in backend/.env.`,
      { code: 'AI_NOT_CONFIGURED', statusCode: 503, provider: providerName, retryable: false }
    );
  }

  const timeout = getTimeoutMs();
  const maxRetries = getMaxRetries();
  let lastError = null;

  for (let attempt = 0; attempt <= maxRetries; attempt += 1) {
    try {
      const body = {
        model,
        messages,
        temperature,
      };
      if (responseFormat) {
        body.response_format = responseFormat;
      }

      const response = await axios.post(endpoint, body, {
        timeout,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey.trim()}`,
        },
      });

      const content = response.data?.choices?.[0]?.message?.content;
      if (!content || typeof content !== 'string') {
        throw new AiProviderError(`${providerName} returned an empty or malformed completion.`, {
          code: 'AI_INVALID_RESPONSE',
          statusCode: 502,
          provider: providerName,
          retryable: false,
        });
      }

      return {
        content,
        modelUsed: response.data?.model || model,
        usage: response.data?.usage || null,
      };
    } catch (err) {
      if (err instanceof AiProviderError) {
        throw err;
      }

      const status = err.response?.status;
      const isTimeout = err.code === 'ECONNABORTED' || String(err.message || '').toLowerCase().includes('timeout');
      const isNetwork = !err.response;
      const isRateLimit = status === 429;
      const isServerErr = status >= 500 && status < 600;
      const retryable = isTimeout || isNetwork || isRateLimit || isServerErr;

      // Safe logging: never log headers, config, or API keys
      console.warn(
        `[AI:${providerName}] Request failed (attempt ${attempt + 1}/${maxRetries + 1}) model=${model} status=${status || err.code || 'network'} msg=${err.message}`
      );

      if (status === 401 || status === 403) {
        throw new AiProviderError(
          `${providerName} authentication failed (HTTP ${status}). Verify your API key configuration.`,
          { code: 'AI_AUTH_ERROR', statusCode: 502, provider: providerName, retryable: false }
        );
      }

      if (status === 400 || status === 404) {
        const providerMsg = err.response?.data?.error?.message || `Bad request to ${providerName}`;
        throw new AiProviderError(`${providerName} rejected the request: ${providerMsg}`, {
          code: 'AI_BAD_REQUEST',
          statusCode: 502,
          provider: providerName,
          retryable: false,
        });
      }

      lastError = new AiProviderError(
        isRateLimit
          ? `${providerName} rate limit exceeded. Please retry shortly.`
          : isTimeout
            ? `${providerName} request timed out after ${timeout}ms.`
            : `${providerName} service is temporarily unavailable (${status || err.code || 'network error'}).`,
        {
          code: isRateLimit ? 'AI_RATE_LIMITED' : isTimeout ? 'AI_TIMEOUT' : 'AI_PROVIDER_UNAVAILABLE',
          statusCode: isRateLimit ? 429 : 503,
          provider: providerName,
          retryable,
        }
      );

      if (retryable && attempt < maxRetries) {
        const retryAfter = parseRetryAfterMs(err.response?.headers);
        const backoff = retryAfter ?? Math.min(8000, 800 * Math.pow(2, attempt) + Math.floor(Math.random() * 250));
        await sleep(backoff);
        continue;
      }

      throw lastError;
    }
  }

  throw lastError;
}
