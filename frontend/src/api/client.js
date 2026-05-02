/**
 * Thin fetch wrapper for VaultKicks backend.
 *
 * - credentials: 'include' so JSESSIONID cookies flow through (used in F2+ for auth)
 * - JSON request/response handling
 * - 4xx/5xx responses throw ApiError with structured info from the backend's
 *   error envelope: { timestamp, status, errorCode, message, path, fieldErrors }
 * - Network failures throw ApiError with status 0
 */

const BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api';

export class ApiError extends Error {
  constructor({ status, errorCode, message, fieldErrors, raw }) {
    super(message || 'API request failed');
    this.name = 'ApiError';
    this.status = status;
    this.errorCode = errorCode;
    this.fieldErrors = fieldErrors || null;
    this.raw = raw;
  }
}

async function request(method, path, { body, headers, query } = {}) {
  let url = `${BASE_URL}${path}`;
  if (query) {
    const qs = new URLSearchParams(query).toString();
    if (qs) url += `?${qs}`;
  }

  const init = {
    method,
    credentials: 'include',
    headers: {
      'Accept': 'application/json',
      ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
      ...(headers || {}),
    },
  };
  if (body !== undefined) {
    init.body = typeof body === 'string' ? body : JSON.stringify(body);
  }

  let response;
  try {
    response = await fetch(url, init);
  } catch (e) {
    throw new ApiError({
      status: 0,
      errorCode: 'NETWORK_ERROR',
      message: e.message || 'Network error — is the backend running?',
      raw: e,
    });
  }

  // 204 No Content
  if (response.status === 204) return null;

  let payload = null;
  const contentType = response.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    try {
      payload = await response.json();
    } catch {
      payload = null;
    }
  } else {
    try {
      payload = await response.text();
    } catch {
      payload = null;
    }
  }

  if (!response.ok) {
    throw new ApiError({
      status: response.status,
      errorCode: payload?.errorCode || 'UNKNOWN',
      message: payload?.message || (
        response.status === 401 ? 'Authentication required' :
        response.status === 403 ? 'Access denied' :
        response.status === 404 ? 'Not found' :
        `Request failed (HTTP ${response.status})`
      ),
      fieldErrors: payload?.fieldErrors,
      raw: payload,
    });
  }

  return payload;
}

export const api = {
  get: (path, opts) => request('GET', path, opts),
  post: (path, body, opts) => request('POST', path, { ...opts, body }),
  put: (path, body, opts) => request('PUT', path, { ...opts, body }),
  patch: (path, body, opts) => request('PATCH', path, { ...opts, body }),
  delete: (path, opts) => request('DELETE', path, opts),
};
