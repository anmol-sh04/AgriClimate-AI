import { callChatCompletions } from './httpClient.js';

const GROQ_ENDPOINT = 'https://api.groq.com/openai/v1/chat/completions';
const DEFAULT_GROQ_MODEL = 'openai/gpt-oss-20b';

export function getGroqConfig() {
  return {
    provider: 'groq',
    model: process.env.GROQ_MODEL?.trim() || DEFAULT_GROQ_MODEL,
    configured: Boolean(process.env.GROQ_API_KEY && process.env.GROQ_API_KEY.trim()),
  };
}

export async function generateWithGroq({ systemPrompt, userPrompt, temperature = 0.2 }) {
  const { model } = getGroqConfig();
  return callChatCompletions({
    providerName: 'groq',
    endpoint: GROQ_ENDPOINT,
    apiKey: process.env.GROQ_API_KEY,
    model,
    temperature,
    messages: [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userPrompt },
    ],
  });
}
