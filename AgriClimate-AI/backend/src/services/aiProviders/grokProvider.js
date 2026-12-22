import { callChatCompletions } from './httpClient.js';

const XAI_ENDPOINT = 'https://api.x.ai/v1/chat/completions';
const DEFAULT_XAI_MODEL = 'grok-2-latest';

export function getGrokConfig() {
  return {
    provider: 'grok',
    model: process.env.XAI_MODEL?.trim() || DEFAULT_XAI_MODEL,
    configured: Boolean(process.env.XAI_API_KEY && process.env.XAI_API_KEY.trim()),
  };
}

export async function generateWithGrok({ systemPrompt, userPrompt, temperature = 0.2 }) {
  const { model } = getGrokConfig();
  return callChatCompletions({
    providerName: 'grok',
    endpoint: XAI_ENDPOINT,
    apiKey: process.env.XAI_API_KEY,
    model,
    temperature,
    messages: [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userPrompt },
    ],
  });
}
