const { REQUEST_TIMEOUT_MS } = require('../config');

function shouldRetry(error) {
  return (
    error.name === 'AbortError' ||
    error.message === 'fetch failed' ||
    error.cause?.code === 'UND_ERR_CONNECT_TIMEOUT'
  );
}

function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function rawRequest(url, options = {}) {
  const {
    method = 'GET',
    headers = {},
    body,
    timeoutMs = REQUEST_TIMEOUT_MS,
    retries = 2,
  } = options;

  for (let attempt = 0; attempt <= retries; attempt += 1) {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const response = await fetch(url, {
        method,
        headers,
        body,
        signal: controller.signal,
      });

      const text = await response.text();
      const contentType = response.headers.get('content-type') || '';
      let parsedBody = text;

      if (text && contentType.includes('application/json')) {
        try {
          parsedBody = JSON.parse(text);
        } catch {
          parsedBody = text;
        }
      }

      return {
        ok: response.ok,
        status: response.status,
        headers: response.headers,
        text,
        body: parsedBody,
      };
    } catch (error) {
      const isLastAttempt = attempt === retries;

      if (!shouldRetry(error) || isLastAttempt) {
        if (error.name === 'AbortError') {
          throw new Error(`Request timed out after ${timeoutMs}ms: ${method} ${url}`);
        }

        throw error;
      }

      await delay(250 * (attempt + 1));
    } finally {
      clearTimeout(timeoutId);
    }
  }
}

module.exports = {
  rawRequest,
};
