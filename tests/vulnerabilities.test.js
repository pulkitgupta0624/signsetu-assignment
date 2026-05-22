const test = require('node:test');
const assert = require('node:assert/strict');

const { buildVideoPayload } = require('../src/fixtures/video');
const { SignSetuClient } = require('../src/lib/api-client');
const {
  createCandidateId,
  decodeToken,
  forgeFutureToken,
} = require('../src/lib/candidate-session');
const { withTestSession, createTestSession } = require('./support/session');
const { delay, waitForCaptions, waitForVideoCompletion } = require('./support/workflow');

test('[BUG] accepts a forged future token without any prior authenticated session', async () => {
  const candidateId = createCandidateId('forged-without-auth');
  const client = new SignSetuClient({
    candidateId,
    token: forgeFutureToken(),
  });

  const createResponse = await client.createVideo(buildVideoPayload());

  assert.equal(createResponse.status, 201);
  assert.equal(createResponse.body.candidate_id, candidateId);

  await client.deleteVideo(createResponse.body.id);
});

test('[BUG] does not bind tokens to the candidate that authenticated', async () => {
  const sessionA = await createTestSession();
  const sessionB = await createTestSession();

  try {
    const crossCandidateClient = sessionB.stableClient.withToken(sessionA.authResponse.body.token);
    const createResponse = await crossCandidateClient.createVideo(buildVideoPayload());

    assert.equal(createResponse.status, 201);
    assert.equal(createResponse.body.candidate_id, sessionB.candidateId);

    sessionB.trackVideo(createResponse.body.id);
  } finally {
    await sessionB.cleanup();
    await sessionA.cleanup();
  }
});

test('[BUG] exposes the video listing endpoint without Authorization', async () => {
  await withTestSession(async ({ authClient, publicClient, trackVideo }) => {
    const createResponse = await authClient.createVideo(buildVideoPayload());
    const videoId = trackVideo(createResponse.body.id);

    const listResponse = await publicClient.listVideos();

    assert.equal(listResponse.status, 200);
    assert.ok(Array.isArray(listResponse.body));
    assert.ok(listResponse.body.some((video) => video.id === videoId));
  });
});

test('[BUG] exposes captions without Authorization once processing is finished', async () => {
  await withTestSession(async ({ authClient, stableClient, publicClient, trackVideo, candidateId }) => {
    const createResponse = await authClient.createVideo(buildVideoPayload());
    const videoId = trackVideo(createResponse.body.id);

    await authClient.processCaptions(videoId);
    await waitForVideoCompletion(stableClient, videoId);

    const captionsResponse = await publicClient.getCaptions(videoId);

    assert.equal(captionsResponse.status, 200);
    assert.equal(captionsResponse.body.length, 1);
    assert.equal(captionsResponse.body[0].candidate_id, candidateId);
    assert.equal(captionsResponse.body[0].video_id, videoId);
  });
});

test('[BUG] only materializes captions after GET /api/videos/{id} is called', async () => {
  await withTestSession(async ({ authClient, stableClient, publicClient, trackVideo }) => {
    const createResponse = await authClient.createVideo(buildVideoPayload());
    const videoId = trackVideo(createResponse.body.id);

    await authClient.processCaptions(videoId);
    await delay(4000);

    const captionsBeforeGet = await publicClient.getCaptions(videoId);
    assert.equal(captionsBeforeGet.status, 200);
    assert.deepEqual(captionsBeforeGet.body, []);

    const completedVideoResponse = await stableClient.getVideo(videoId);
    assert.equal(completedVideoResponse.status, 200);
    assert.equal(completedVideoResponse.body.status, 'completed');

    const captionsAfterGet = await publicClient.getCaptions(videoId);
    assert.equal(captionsAfterGet.status, 200);
    assert.equal(captionsAfterGet.body.length, 1);
  });
});

test('[BUG] returns 204 for deletes that do not delete anything', async () => {
  const ownerSession = await createTestSession();
  const attackerSession = await createTestSession();

  try {
    const createResponse = await ownerSession.authClient.createVideo(buildVideoPayload());
    const videoId = ownerSession.trackVideo(createResponse.body.id);

    const foreignDeleteResponse = await attackerSession.stableClient.deleteVideo(videoId);
    assert.equal(foreignDeleteResponse.status, 204);

    const ownerCanStillReadVideo = await ownerSession.stableClient.getVideo(videoId);
    assert.equal(ownerCanStillReadVideo.status, 200);

    const nonexistentDeleteResponse = await attackerSession.stableClient.deleteVideo('not-a-real-video-id');
    assert.equal(nonexistentDeleteResponse.status, 204);
  } finally {
    await attackerSession.cleanup();
    await ownerSession.cleanup();
  }
});

test('[BUG] candidate IDs remain locked even after the 5-second auth token expires', async () => {
  const candidateId = createCandidateId('sticky-candidate');
  const client = new SignSetuClient({ candidateId });

  const firstAuth = await client.authenticate();
  assert.equal(firstAuth.status, 201);
  assert.equal(decodeToken(firstAuth.body.token), firstAuth.body.expiresAt);

  await delay(5500);

  const secondAuth = await client.authenticate();
  assert.equal(secondAuth.status, 409);
  assert.equal(secondAuth.body.error, 'StateCollision');
});

test('[BONUS BUG] ignores the title supplied during video creation', async () => {
  await withTestSession(async ({ authClient, trackVideo }) => {
    const requestedTitle = `Custom Title ${Date.now()}`;
    const createResponse = await authClient.createVideo({ title: requestedTitle });

    trackVideo(createResponse.body.id);

    assert.equal(createResponse.status, 201);
    assert.notEqual(createResponse.body.title, requestedTitle);
    assert.equal(createResponse.body.title, 'New Video');
  });
});

test('[BONUS BUG] allows re-processing a completed video instead of rejecting the duplicate request', async () => {
  await withTestSession(async ({ authClient, stableClient, trackVideo }) => {
    const createResponse = await authClient.createVideo(buildVideoPayload());
    const videoId = trackVideo(createResponse.body.id);

    await authClient.processCaptions(videoId);
    await waitForVideoCompletion(stableClient, videoId);
    await waitForCaptions(stableClient, videoId);

    const reprocessResponse = await stableClient.processCaptions(videoId);
    assert.equal(reprocessResponse.status, 202);

    const afterReprocess = await stableClient.getVideo(videoId);
    assert.equal(afterReprocess.status, 200);
    assert.equal(afterReprocess.body.id, videoId);
  });
});
