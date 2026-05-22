const { CANDIDATE_ID_PREFIX, FORGED_TOKEN_TTL_MS } = require('../config');

function createCandidateId(prefix = CANDIDATE_ID_PREFIX) {
  const entropy = Math.random().toString(36).slice(2, 8);
  return `${prefix}-${Date.now()}-${entropy}`;
}

function encodeToken(expiresAtMs) {
  return Buffer.from(String(expiresAtMs)).toString('base64');
}

function decodeToken(token) {
  return Number(Buffer.from(token, 'base64').toString('utf8'));
}

function forgeFutureToken(ttlMs = FORGED_TOKEN_TTL_MS) {
  return encodeToken(Date.now() + ttlMs);
}

module.exports = {
  createCandidateId,
  decodeToken,
  encodeToken,
  forgeFutureToken,
};
