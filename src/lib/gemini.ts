import { GoogleGenerativeAI } from '@google/generative-ai';

const apiKey = import.meta.env.VITE_GEMINI_API_KEY;

let aiInstance: GoogleGenerativeAI | null = null;

export function getGeminiClient(): GoogleGenerativeAI {
  if (!aiInstance) {
    if (!apiKey) {
      throw new Error(
        'VITE_GEMINI_API_KEY is not set in your .env file.'
      );
    }
    aiInstance = new GoogleGenerativeAI(apiKey);
  }
  return aiInstance;
}

/**
 * Build the structured prompt for ecosystem analysis.
 * Expects a telemetry object with atmospheric data.
 */
export function buildEcoPrompt(telemetry: Record<string, unknown>): string {
  return `You are a local ecosystem data scientist auditing hyper-local environmental sensor arrays. Current telemetry payload: ${JSON.stringify(telemetry)}. Output exactly three sentences. Sentence 1: Formally diagnose the current atmospheric balance based on the PM2.5 to ozone ratio. Sentence 2: Detail the direct implications this has for local residential spaces. Sentence 3: State one precise micro-environmental lifestyle optimization or architectural recommendation. Maintain a highly professional, academic tone. Do not include markdown bullet points, bold labels, or exclamation marks.`;
}
