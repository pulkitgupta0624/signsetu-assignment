const assert = require('node:assert/strict');

function assertVideoShape(video, expected = {}) {
  assert.equal(typeof video.id, 'string');
  assert.equal(typeof video.candidate_id, 'string');
  assert.equal(typeof video.title, 'string');
  assert.ok(['pending', 'processing', 'completed'].includes(video.status));

  if (expected.videoId) {
    assert.equal(video.id, expected.videoId);
  }

  if (expected.candidateId) {
    assert.equal(video.candidate_id, expected.candidateId);
  }
}

function assertCaptionShape(caption, expected = {}) {
  assert.equal(typeof caption.id, 'string');
  assert.equal(typeof caption.video_id, 'string');
  assert.equal(typeof caption.candidate_id, 'string');
  assert.equal(typeof caption.text, 'string');
  assert.ok(caption.text.length > 0);

  if (expected.videoId) {
    assert.equal(caption.video_id, expected.videoId);
  }

  if (expected.candidateId) {
    assert.equal(caption.candidate_id, expected.candidateId);
  }
}

module.exports = {
  assertCaptionShape,
  assertVideoShape,
};
