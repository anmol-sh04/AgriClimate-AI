import { generateWithOpenAI, getOpenAiConfig } from './aiProviders/openaiProvider.js';
import { generateWithGrok, getGrokConfig } from './aiProviders/grokProvider.js';
import { generateWithGroq, getGroqConfig } from './aiProviders/groqProvider.js';
import { AiProviderError } from './aiProviders/httpClient.js';
import {
  buildAssistantSystemPrompt,
  buildAssistantUserPrompt,
  buildIrrigationSystemPrompt,
  buildIrrigationUserPrompt,
} from './aiPrompt.js';
import { computeAgronomyMetrics } from './agronomyCalculator.js';
import {
  validateAndNormalizeAiResponse,
  validateAssistantResponse,
  validateFarmContextInput,
} from './aiResponseValidator.js';

function resolveActiveProvider() {
  const raw = String(process.env.AI_PROVIDER || 'groq').trim().toLowerCase();
  if (raw === 'groq') {
    return {
      name: 'groq',
      config: getGroqConfig(),
      generate: generateWithGroq,
    };
  }
  if (raw === 'grok' || raw === 'xai') {
    return {
      name: 'grok',
      config: getGrokConfig(),
      generate: generateWithGrok,
    };
  }
  if (raw === 'openai') {
    return {
      name: 'openai',
      config: getOpenAiConfig(),
      generate: generateWithOpenAI,
    };
  }
  throw new AiProviderError(
    `Unsupported AI_PROVIDER "${raw}". Supported values are "groq", "openai", and "grok".`,
    { code: 'AI_INVALID_PROVIDER', statusCode: 500, provider: raw, retryable: false }
  );
}

export async function callAiRecommend(payload, isSimulation = false) {
  const provider = resolveActiveProvider();
  const { sanitized, missingFields } = validateFarmContextInput(payload);
  const agronomy = computeAgronomyMetrics(sanitized);

  const systemPrompt = buildIrrigationSystemPrompt();
  const userPrompt = buildIrrigationUserPrompt(sanitized, agronomy, missingFields, isSimulation);

  const completion = await provider.generate({
    systemPrompt,
    userPrompt,
    temperature: 0.2,
  });

  return validateAndNormalizeAiResponse(completion.content, {
    providerName: provider.name,
    modelUsed: completion.modelUsed,
    input: sanitized,
    agronomy,
    missingFields,
  });
}

export async function callAiAssistant(question, language, context, latestRecommendation = null) {
  const provider = resolveActiveProvider();
  const { sanitized } = validateFarmContextInput(context);
  const agronomy = computeAgronomyMetrics(sanitized);

  const systemPrompt = buildAssistantSystemPrompt(language);
  const userPrompt = buildAssistantUserPrompt(question, sanitized, agronomy, latestRecommendation);

  const completion = await provider.generate({
    systemPrompt,
    userPrompt,
    temperature: 0.3,
  });

  const validated = validateAssistantResponse(completion.content, {
    providerName: provider.name,
    modelUsed: completion.modelUsed,
  });

  return {
    ...validated,
    grounded_decision: latestRecommendation?.decision || null,
    grounded_volume_liters: latestRecommendation?.recommendedVolumeLiters ?? null,
  };
}

export async function fetchAiModelInfo() {
  try {
    const provider = resolveActiveProvider();
    return {
      reachable: provider.config.configured,
      provider: provider.name,
      model: provider.config.model,
      configured: provider.config.configured,
      availableProviders: {
        groq: getGroqConfig(),
        openai: getOpenAiConfig(),
        grok: getGrokConfig(),
      },
    };
  } catch (err) {
    return {
      reachable: false,
      provider: process.env.AI_PROVIDER || 'unknown',
      configured: false,
      error: err.message,
    };
  }
}

export { AiProviderError };
