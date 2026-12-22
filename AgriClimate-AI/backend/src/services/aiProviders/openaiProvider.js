import { callChatCompletions } from './httpClient.js';

const OPENAI_ENDPOINT = 'https://api.openai.com/v1/chat/completions';
const DEFAULT_OPENAI_MODEL = 'gpt-4o-mini';

export function getOpenAiConfig() {
  return {
    provider: 'openai',
    model: process.env.OPENAI_MODEL?.trim() || DEFAULT_OPENAI_MODEL,
    configured: Boolean(process.env.OPENAI_API_KEY && process.env.OPENAI_API_KEY.trim()),
  };
}

export async function generateWithOpenAI({ systemPrompt, userPrompt, temperature = 0.2 }) {
  const { model } = getOpenAiConfig();
  return callChatCompletions({
    providerName: 'openai',
    endpoint: OPENAI_ENDPOINT,
    apiKey: process.env.OPENAI_API_KEY,
    model,
    temperature,
    messages: [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userPrompt },
    ],
  });
}
