const assert = require('node:assert/strict');

const { SignSetuClient } = require('../../src/lib/api-client');
const { createCandidateId, forgeFutureToken } = require('../../src/lib/candidate-session');

async function createTestSession() {
  const candidateId = createCandidateId();
  const baseClient = new SignSetuClient({ candidateId });
  const authResponse = await baseClient.authenticate();

  assert.equal(authResponse.status, 201, `Expected auth to succeed for ${candidateId}`);
  assert.equal(typeof authResponse.body.token, 'string');
  assert.equal(typeof authResponse.body.expiresAt, 'number');

  const trackedVideoIds = new Set();

  return {
    candidateId,
    authResponse,
    authClient: baseClient.withToken(authResponse.body.token),
    stableClient: baseClient.withToken(forgeFutureToken()),
    publicClient: baseClient.withToken(null),
    trackVideo(videoId) {
      trackedVideoIds.add(videoId);
      return videoId;
    },
    forgetVideo(videoId) {
      trackedVideoIds.delete(videoId);
    },
    async cleanup() {
      const cleanupClient = baseClient.withToken(forgeFutureToken());

      for (const videoId of trackedVideoIds) {
        try {
          await cleanupClient.deleteVideo(videoId);
        } catch {
          // Cleanup should never hide the test failure that happened earlier.
        }
      }
    },
  };
}

async function withTestSession(callback) {
  const session = await createTestSession();

  try {
    await callback(session);
  } finally {
    await session.cleanup();
  }
}

module.exports = {
  createTestSession,
  withTestSession,
};
