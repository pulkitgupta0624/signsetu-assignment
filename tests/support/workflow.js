const assert = require('node:assert/strict');

const { waitFor, delay } = require('../../src/lib/poll');

async function waitForVideoCompletion(client, videoId) {
  const response = await waitFor(
    () => client.getVideo(videoId),
    {
      description: `video ${videoId} to complete`,
      predicate: (result) => result.status === 200 && result.body.status === 'completed',
    }
  );

  assert.equal(response.body.id, videoId);
  return response;
}

async function waitForCaptions(client, videoId) {
  return waitFor(
    () => client.getCaptions(videoId),
    {
      description: `captions for video ${videoId}`,
      predicate: (result) =>
        result.status === 200 &&
        Array.isArray(result.body) &&
        result.body.length > 0,
    }
  );
}

module.exports = {
  delay,
  waitForCaptions,
  waitForVideoCompletion,
};
