import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';

import { completeGroqChat, GroqServiceError } from '../services/groqService.js';

const originalFetch = globalThis.fetch;
const originalApiKey = process.env.GROQ_API_KEY;
const originalModel = process.env.GROQ_MODEL;

afterEach(() => {
  globalThis.fetch = originalFetch;
  if (originalApiKey === undefined) delete process.env.GROQ_API_KEY;
  else process.env.GROQ_API_KEY = originalApiKey;
  if (originalModel === undefined) delete process.env.GROQ_MODEL;
  else process.env.GROQ_MODEL = originalModel;
});

test('rejects calls without a Groq key without making a network request', async () => {
  delete process.env.GROQ_API_KEY;
  globalThis.fetch = () => assert.fail('fetch should not be called without a key');
  await assert.rejects(completeGroqChat({ messages: [{ role: 'user', content: 'Hi' }] }), (error) => {
    assert.ok(error instanceof GroqServiceError);
    assert.equal(error.code, 'NOT_CONFIGURED');
    assert.equal(error.status, 503);
    return true;
  });
});

test('sends configured model and structured response mode to Groq', async () => {
  process.env.GROQ_API_KEY = 'test-only-key';
  process.env.GROQ_MODEL = 'openai/gpt-oss-120b';
  let requestUrl;
  let requestBody;
  globalThis.fetch = async (url, options) => {
    requestUrl = url;
    requestBody = JSON.parse(options.body);
    return new Response(JSON.stringify({ choices: [{ message: { content: '{"ok":true}' } }] }), { status: 200 });
  };
  const result = await completeGroqChat({ messages: [{ role: 'user', content: 'Return JSON' }], responseFormat: { type: 'json_object' } });
  assert.equal(result, '{"ok":true}');
  assert.equal(requestUrl, 'https://api.groq.com/openai/v1/chat/completions');
  assert.equal(requestBody.model, 'openai/gpt-oss-120b');
  assert.equal(requestBody.reasoning_effort, 'low');
  assert.deepEqual(requestBody.response_format, { type: 'json_object' });
});

test('maps provider rate limits to a clear application error', async () => {
  process.env.GROQ_API_KEY = 'test-only-key';
  globalThis.fetch = async () => new Response(JSON.stringify({ error: { message: 'slow down' } }), { status: 429 });
  await assert.rejects(completeGroqChat({ messages: [{ role: 'user', content: 'Hi' }] }), (error) => {
    assert.equal(error.code, 'RATE_LIMITED');
    assert.equal(error.status, 503);
    return true;
  });
});

test('identifies backend DNS failures without exposing credentials', async () => {
  process.env.GROQ_API_KEY = 'test-only-key';
  globalThis.fetch = async () => {
    const cause = Object.assign(new Error('name lookup failed'), { code: 'ENOTFOUND' });
    throw Object.assign(new TypeError('fetch failed', { cause }), {});
  };
  await assert.rejects(completeGroqChat({ messages: [{ role: 'user', content: 'Hi' }] }), (error) => {
    assert.equal(error.code, 'DNS_ERROR');
    assert.equal(error.status, 502);
    assert.match(error.message, /could not resolve api\.groq\.com/i);
    assert.doesNotMatch(error.message, /test-only-key/);
    return true;
  });
});
