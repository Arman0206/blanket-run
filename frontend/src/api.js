const BASE_URL = (import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:3000/dev").replace(/\/+$/, "");

async function requestJson(path, options = {}) {
  const res = await fetch(`${BASE_URL}${path}`, {
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {}),
    },
    ...options,
  });

  const text = await res.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = { raw: text };
  }

  if (!res.ok) {
    const message = data?.error || data?.message || `Request failed with status ${res.status}`;
    const err = new Error(message);
    err.status = res.status;
    err.data = data;
    throw err;
  }

  return data;
}

export function listStock() {
  return requestJson("/stock", { method: "GET" });
}

export function listRequests() {
  return requestJson("/requests", { method: "GET" });
}

export function createRequest(payload) {
  return requestJson("/requests", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function matchRequest(requestId) {
  return requestJson(`/requests/${encodeURIComponent(requestId)}/match`, {
    method: "POST",
  });
}

export function createClaim(payload) {
  return requestJson("/claims", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function cancelClaim(claimId) {
  return requestJson(`/claims/${encodeURIComponent(claimId)}/cancel`, {
    method: "POST",
  });
}
