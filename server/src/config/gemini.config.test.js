import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  FALLBACK_MODEL_NAME,
  generateContentWithFallback,
  MODEL_NAME,
  withGeminiModelFallback,
} from './gemini.config.js';

test('uses the fallback model when Gemini reports temporary unavailability', async () => {
  const models = [];
  const client = {
    models: {
      async generateContent(request) {
        models.push(request.model);
        if (request.model === MODEL_NAME) {
          throw new Error(
            '{"error":{"code":503,"message":"This model is currently experiencing high demand.","status":"UNAVAILABLE"}}'
          );
        }
        return { text: 'fallback response' };
      },
    },
  };

  const response = await generateContentWithFallback(client, 'prompt');

  assert.equal(response.text, 'fallback response');
  assert.deepEqual(models, [MODEL_NAME, FALLBACK_MODEL_NAME]);
});

test('retries agent work with the fallback model after temporary unavailability', async () => {
  const attemptedModels = [];
  const result = await withGeminiModelFallback(async (model) => {
    attemptedModels.push(model);
    if (model === MODEL_NAME) {
      const error = new Error('UNAVAILABLE');
      error.status = 503;
      throw error;
    }
    return 'agent response';
  });

  assert.equal(result, 'agent response');
  assert.deepEqual(attemptedModels, [MODEL_NAME, FALLBACK_MODEL_NAME]);
});

test('does not retry non-transient Gemini errors', async () => {
  let calls = 0;
  const client = {
    models: {
      async generateContent() {
        calls += 1;
        const error = new Error('Invalid request');
        error.status = 400;
        throw error;
      },
    },
  };

  await assert.rejects(
    generateContentWithFallback(client, 'prompt'),
    (error) => error.statusCode === 502
  );
  assert.equal(calls, 1);
});

test('returns a retryable service error when Gemini quota is exhausted', async () => {
  const client = {
    models: {
      async generateContent() {
        const error = new Error('RESOURCE_EXHAUSTED');
        error.status = 429;
        throw error;
      },
    },
  };

  await assert.rejects(
    generateContentWithFallback(client, 'prompt'),
    (error) => error.statusCode === 503 && /temporarily busy/.test(error.message)
  );
});
