import { GoogleGenAI } from "@google/genai";

const MODEL_NAME = "gemini-3.5-flash-lite";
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

const generateContent = async (prompt) => {
  const client = getAIClient();
  try {
    const response = await client.models.generateContent({
      model: MODEL_NAME,
      contents: prompt,
    });
    return response.text;
  } catch (error) {
    console.error("Gemini API Error:", error.message);
    throw new Error(`Gemini API failed: ${error.message}`);
  }
};

export { getAIClient, MODEL_NAME, generateContent };