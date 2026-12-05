const API_BASE = import.meta.env.VITE_API_BASE_URL || '';

async function request(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    ...options,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

export const api = {
  getConfig: () => request('/api/config'),
  getSurvival: () => request('/api/survival'),
  getRotation: () => request('/api/rotation'),
  getPublicBenchmarks: () => request('/api/public/benchmarks'),
  getEmbedToken: (mint) => request(`/api/embed/token/${encodeURIComponent(mint)}`),
  decodeBrief: (encoded) =>
    request('/api/brief/decode', {
      method: 'POST',
      body: JSON.stringify({ encoded }),
    }),
  generateThread: (byok = null) =>
    request('/api/editorial/thread', {
      method: 'POST',
      body: JSON.stringify({ byok }),
    }),
  generateBroadcastScript: (payload) =>
    request('/api/broadcast/script', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  generateBroadcastVoice: (payload) =>
    request('/api/broadcast/voice', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
};
