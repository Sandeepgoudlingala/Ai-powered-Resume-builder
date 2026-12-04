import { GoogleGenAI } from "@google/genai";

const MODEL_NAME = "gemini-3.5-flash-lite";
const FALLBACK_MODEL_NAME = "gemini-3.8-flash";
let ai;

const getAIClient = () => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    const error = new Error('AI features are unavailable because GEMINI_API_KEY is not configured.');
    error.statusCode = 503;
    throw error;
  }

  if (!ai) {
    ai = new GoogleGenAI({ apiKey });
  }
  return ai;
};

const getProviderStatus = (error) => {
  const status = Number(error?.status || error?.statusCode || error?.code);
  if (Number.isFinite(status) && status > 0) return status;

  const details = [error?.message, error?.status, error?.statusCode, error?.code]
    .filter(Boolean)
    .join(' ')
    .toUpperCase();
  if (details.includes('UNAVAILABLE')) return 503;
  if (details.includes('RESOURCE_EXHAUSTED')) return 429;
  if (details.includes('DEADLINE_EXCEEDED')) return 504;
  return null;
};

const isModelUnavailable = (error) => {
  const status = getProviderStatus(error);
  const details = [error?.message, error?.status, error?.statusCode, error?.code]
    .filter(Boolean)
    .join(' ');
  return [500, 502, 503, 504].includes(status)
    || /UNAVAILABLE|INTERNAL|DEADLINE_EXCEEDED/i.test(details);
};

const toAIServiceError = (error) => {
  const status = getProviderStatus(error);
  const details = [error?.message, error?.status, error?.statusCode, error?.code]
    .filter(Boolean)
    .join(' ');
  const temporary = [429, 500, 502, 503, 504].includes(status)
    || /UNAVAILABLE|RESOURCE_EXHAUSTED|INTERNAL|DEADLINE_EXCEEDED/i.test(details);
  const serviceError = new Error(
    temporary
      ? 'The AI service is temporarily busy. Please try again shortly.'
      : 'The AI service could not process the request. Please try again later.',
    { cause: error }
  );
  serviceError.statusCode = temporary ? 503 : 502;
  return serviceError;
};

export const withGeminiModelFallback = async (operation) => {
  try {
    return await operation(MODEL_NAME);
  } catch (primaryError) {
    if (!isModelUnavailable(primaryError)) {
      throw toAIServiceError(primaryError);
    }

    try {
      return await operation(FALLBACK_MODEL_NAME);
    } catch (fallbackError) {
      throw toAIServiceError(fallbackError);
    }
  }
};

export const generateContentWithFallback = (client, contents) =>
  withGeminiModelFallback((model) => client.models.generateContent({ model, contents }));

const generateModelContent = async (contents) => {
  const client = getAIClient();
  try {
    return await generateContentWithFallback(client, contents);
  } catch (error) {
    console.error('Gemini API Error:', error.cause?.message || error.message);
    throw error;
  }
};

const generateContent = async (prompt) => {
  const response = await generateModelContent(prompt);
  if (typeof response.text !== 'string' || !response.text.trim()) {
    const error = new Error('The AI service returned an empty response. Please try again.');
    error.statusCode = 502;
    throw error;
  }
  return response.text;
};

export { getAIClient, MODEL_NAME, FALLBACK_MODEL_NAME, generateContent, generateModelContent };