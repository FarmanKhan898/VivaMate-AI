const GROQ_BASE_URL = (process.env.GROQ_BASE_URL || 'https://api.groq.com/openai/v1').replace(/\/$/, '');

export class GroqServiceError extends Error {
  constructor(message, status = 502, code = 'GROQ_ERROR') {
    super(message);
    this.name = 'GroqServiceError';
    this.status = status;
    this.code = code;
  }
}

export async function completeGroqChat({
  messages,
  model = process.env.GROQ_MODEL || 'openai/gpt-oss-120b',
  temperature = 0.5,
  maxCompletionTokens = 1200,
  responseFormat,
  timeoutMs = 60000,
}) {
  const apiKey = process.env.GROQ_API_KEY?.trim();
  if (!apiKey) throw new GroqServiceError('AI is not configured. Add GROQ_API_KEY to backend/.env.', 503, 'NOT_CONFIGURED');
  if (!Array.isArray(messages) || messages.length === 0) {
    throw new GroqServiceError('A valid chat message list is required.', 400, 'INVALID_REQUEST');
  }

  let response;
  try {
    response = await fetch(`${GROQ_BASE_URL}/chat/completions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
      body: JSON.stringify({
        model,
        messages,
        temperature,
        max_completion_tokens: maxCompletionTokens,
        ...(model.startsWith('openai/gpt-oss') ? { reasoning_effort: 'low' } : {}),
        ...(responseFormat ? { response_format: responseFormat } : {}),
      }),
      signal: AbortSignal.timeout(timeoutMs),
    });
  } catch (error) {
    const timedOut = error.name === 'TimeoutError' || error.name === 'AbortError';
    const cause = error?.cause;
    const dnsFailure = ['ENOTFOUND', 'EAI_AGAIN'].includes(cause?.code);
    console.error(
      'Groq transport failed:',
      cause?.code || error.name,
      String(cause?.message || error.message || 'Unknown fetch error').slice(0, 240)
    );
    throw new GroqServiceError(
      timedOut
        ? 'Groq request timed out. Please try again.'
        : dnsFailure
          ? 'The backend could not resolve api.groq.com. Check the backend DNS or internet connection.'
          : 'Could not reach Groq. Check the backend network connection.',
      502,
      timedOut ? 'TIMEOUT' : dnsFailure ? 'DNS_ERROR' : 'NETWORK_ERROR'
    );
  }

  const result = await response.json().catch(() => ({}));
  if (response.status === 401 || response.status === 403) {
    throw new GroqServiceError('Groq rejected the API key. Check GROQ_API_KEY in backend/.env.', 503, 'INVALID_KEY');
  }
  if (response.status === 429) {
    throw new GroqServiceError('Groq is rate-limiting requests. Please wait and try again.', 503, 'RATE_LIMITED');
  }
  if (!response.ok) {
    console.error('Groq provider error:', response.status, result.error?.message || 'Unknown provider error');
    throw new GroqServiceError('Groq could not complete the request. Check the configured model and try again.');
  }

  const content = result.choices?.[0]?.message?.content;
  if (typeof content !== 'string' || !content.trim()) {
    throw new GroqServiceError('Groq returned an empty response. Please try again.');
  }
  return content.trim();
}
