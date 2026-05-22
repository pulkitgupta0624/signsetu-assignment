const { BASE_URL } = require('../config');
const { rawRequest } = require('./http');

class SignSetuClient {
  constructor({ baseUrl = BASE_URL, candidateId, token = null } = {}) {
    this.baseUrl = baseUrl;
    this.candidateId = candidateId;
    this.token = token;
  }

  withToken(token) {
    return new SignSetuClient({
      baseUrl: this.baseUrl,
      candidateId: this.candidateId,
      token,
    });
  }

  withCandidateId(candidateId) {
    return new SignSetuClient({
      baseUrl: this.baseUrl,
      candidateId,
      token: this.token,
    });
  }

  async request(path, options = {}) {
    const {
      method = 'GET',
      body,
      token = this.token,
      candidateId = this.candidateId,
      headers = {},
      timeoutMs,
    } = options;

    const requestHeaders = {
      'X-Candidate-ID': candidateId,
      ...headers,
    };

    if (token) {
      requestHeaders.Authorization = `Bearer ${token}`;
    }

    if (body !== undefined) {
      requestHeaders['Content-Type'] = 'application/json';
    }

    return rawRequest(`${this.baseUrl}${path}`, {
      method,
      headers: requestHeaders,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      timeoutMs,
    });
  }

  authenticate() {
    return this.request('/api/auth', {
      method: 'POST',
      body: {},
      token: null,
    });
  }

  createVideo(payload = {}) {
    return this.request('/api/videos', {
      method: 'POST',
      body: payload,
    });
  }

  listVideos({ limit } = {}) {
    const query = limit === undefined ? '' : `?limit=${encodeURIComponent(limit)}`;
    return this.request(`/api/videos${query}`);
  }

  getVideo(videoId) {
    return this.request(`/api/videos/${videoId}`);
  }

  processCaptions(videoId) {
    return this.request(`/api/videos/${videoId}/process-captions`, {
      method: 'POST',
      body: {},
    });
  }

  deleteVideo(videoId) {
    return this.request(`/api/videos/${videoId}`, {
      method: 'DELETE',
    });
  }

  getCaptions(videoId) {
    return this.request(`/api/captions?videoId=${encodeURIComponent(videoId)}`);
  }
}

module.exports = {
  SignSetuClient,
};
