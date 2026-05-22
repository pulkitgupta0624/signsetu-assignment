function buildVideoPayload(overrides = {}) {
  return {
    title: `QA Video ${Date.now()}`,
    ...overrides,
  };
}

module.exports = {
  buildVideoPayload,
};
