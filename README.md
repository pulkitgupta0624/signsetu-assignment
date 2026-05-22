# SignSetu QA Backend Assignment

Automated JavaScript test suite for the SignSetu Video Caption Processing Pipeline sandbox.

## Stack

- Node.js built-in test runner (`node:test`)
- Native `fetch`
- No third-party runtime dependencies

## How to run

```bash
npm test
```

Optional environment variables:

- `BASE_URL` - defaults to `https://qa-testing-navy.vercel.app`
- `CANDIDATE_ID_PREFIX` - defaults to `pulki-signsetu-qa`
- `REQUEST_TIMEOUT_MS`
- `PROCESSING_TIMEOUT_MS`
- `PROCESSING_POLL_INTERVAL_MS`

## Testing strategy

The suite is split into two layers:

1. `tests/workflow.test.js`
   Validates the end-to-end lifecycle required in the brief:
   `POST /api/auth` -> `POST /api/videos` -> `POST /api/videos/{id}/process-captions` -> verification -> `DELETE /api/videos/{id}`.

2. `tests/vulnerabilities.test.js`
   Reproduces the backend flaws in a deterministic way so the suite stays repeatable and shows exactly what is broken.

### Handling the asynchronous nature

- Caption generation is polled with a reusable `waitFor(...)` helper.
- Each test run generates a fresh `X-Candidate-ID` to avoid state collisions across runs.
- The sandbox issues 5-second tokens, so the suite authenticates normally and then uses an isolated long-lived token path inside the negative checks and completion polling to keep the async assertions repeatable.

## Bugs and vulnerabilities caught by the suite

### Critical

1. Forged-token auth bypass  
   A base64-encoded future timestamp is accepted as a valid bearer token, even without calling `/api/auth` first.

2. Tokens are not candidate-bound  
   A token obtained under candidate A can be reused to create data under candidate B.

3. `GET /api/videos` is publicly readable  
   The video listing endpoint responds with `200` even when the `Authorization` header is omitted.

4. `GET /api/captions` is publicly readable  
   Completed captions can be fetched without `Authorization`.

5. `DELETE /api/videos/{id}` returns false-positive success  
   It returns `204` for foreign or nonexistent video IDs, which hides real cleanup failures.

6. Lazy completion/materialization bug  
   Caption generation does not fully finalize until `GET /api/videos/{id}` is called, so captions remain empty even after the completion timestamp has passed.

### Bonus

1. Candidate IDs are sticky across runs  
   Re-authenticating with the same candidate ID after token expiry still returns `409 StateCollision`, which breaks repeatability if IDs are reused.

2. Video creation ignores the submitted title  
   The API stores `"New Video"` instead of the provided title.

3. Caption processing is not idempotent  
   A completed video can be sent back to `processing` by calling `process-captions` again.

## Project structure

```text
src/
  config.js
  fixtures/video.js
  lib/
    api-client.js
    candidate-session.js
    http.js
    poll.js
tests/
  support/
    assertions.js
    session.js
    workflow.js
  vulnerabilities.test.js
  workflow.test.js
```
