const test = require('node:test');
const assert = require('node:assert/strict');

const { buildVideoPayload } = require('../src/fixtures/video');
const { assertCaptionShape, assertVideoShape } = require('./support/assertions');
const { withTestSession } = require('./support/session');
const { waitForCaptions, waitForVideoCompletion } = require('./support/workflow');

test('workflow: authenticate, create, process, verify integrity, and teardown a video', async () => {
  await withTestSession(async ({ candidateId, authResponse, stableClient, trackVideo, forgetVideo }) => {
    assert.match(authResponse.body.token, /^[A-Za-z0-9+/=]+$/);
    assert.ok(authResponse.body.expiresAt > Date.now());

    const requestedVideo = buildVideoPayload();
    const createResponse = await stableClient.createVideo(requestedVideo);

    assert.equal(createResponse.status, 201);
    assertVideoShape(createResponse.body, { candidateId });
    assert.equal(createResponse.body.status, 'pending');

    const videoId = trackVideo(createResponse.body.id);
    const triggerResponse = await stableClient.processCaptions(videoId);

    assert.equal(triggerResponse.status, 202);
    assert.equal(triggerResponse.body.message, 'Processing started');

    const completedVideoResponse = await waitForVideoCompletion(stableClient, videoId);
    assertVideoShape(completedVideoResponse.body, { candidateId, videoId });
    assert.equal(completedVideoResponse.body.status, 'completed');
    assert.ok(completedVideoResponse.body.processing_complete_at);

    const captionsResponse = await waitForCaptions(stableClient, videoId);
    assert.equal(captionsResponse.status, 200);
    assert.equal(captionsResponse.body.length, 1);
    assertCaptionShape(captionsResponse.body[0], { candidateId, videoId });

    const deleteResponse = await stableClient.deleteVideo(videoId);
    assert.equal(deleteResponse.status, 204);

    const deletedVideoResponse = await stableClient.getVideo(videoId);
    assert.equal(deletedVideoResponse.status, 404);

    const listedVideosResponse = await stableClient.listVideos();
    assert.equal(listedVideosResponse.status, 200);
    assert.ok(Array.isArray(listedVideosResponse.body));
    assert.ok(!listedVideosResponse.body.some((video) => video.id === videoId));

    forgetVideo(videoId);
  });
});
