const {
  PROCESSING_POLL_INTERVAL_MS,
  PROCESSING_TIMEOUT_MS,
} = require('../config');

function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function waitFor(check, options = {}) {
  const {
    predicate,
    timeoutMs = PROCESSING_TIMEOUT_MS,
    intervalMs = PROCESSING_POLL_INTERVAL_MS,
    description = 'condition',
  } = options;

  const startedAt = Date.now();
  let lastValue;

  while (Date.now() - startedAt <= timeoutMs) {
    lastValue = await check();

    if (predicate(lastValue)) {
      return lastValue;
    }

    await delay(intervalMs);
  }

  throw new Error(
    `Timed out waiting for ${description}. Last value: ${JSON.stringify(lastValue, null, 2)}`
  );
}

module.exports = {
  delay,
  waitFor,
};
