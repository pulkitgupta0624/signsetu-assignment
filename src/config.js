const BASE_URL = process.env.BASE_URL || 'https://qa-testing-navy.vercel.app';
const CANDIDATE_ID_PREFIX = process.env.CANDIDATE_ID_PREFIX || 'pulki-signsetu-qa';
const REQUEST_TIMEOUT_MS = Number(process.env.REQUEST_TIMEOUT_MS || 15000);
const PROCESSING_TIMEOUT_MS = Number(process.env.PROCESSING_TIMEOUT_MS || 15000);
const PROCESSING_POLL_INTERVAL_MS = Number(process.env.PROCESSING_POLL_INTERVAL_MS || 750);
const FORGED_TOKEN_TTL_MS = Number(process.env.FORGED_TOKEN_TTL_MS || 10 * 60 * 1000);

module.exports = {
  BASE_URL,
  CANDIDATE_ID_PREFIX,
  REQUEST_TIMEOUT_MS,
  PROCESSING_TIMEOUT_MS,
  PROCESSING_POLL_INTERVAL_MS,
  FORGED_TOKEN_TTL_MS,
};
