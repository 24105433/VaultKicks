import { api, ApiError } from './client.js';

/**
 * POST /api/auth/login
 * Backend expects application/x-www-form-urlencoded, NOT JSON.
 * On success, returns 200 OK and sets JSESSIONID cookie.
 */
export async function login(email, password) {
  const body = new URLSearchParams({ email, password }).toString();
  const url = `${import.meta.env.VITE_API_BASE_URL || '/api'}/auth/login`;

  let response;
  try {
    response = await fetch(url, {
      method: 'POST',
      credentials: 'include',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'Accept': 'application/json',
      },
      body,
    });
  } catch (e) {
    throw new ApiError({
      status: 0,
      errorCode: 'NETWORK_ERROR',
      message: e.message || 'Network error',
      raw: e,
    });
  }

  if (!response.ok) {
    let payload = null;
    try { payload = await response.json(); } catch { /* ignore */ }
    throw new ApiError({
      status: response.status,
      errorCode: payload?.errorCode || 'LOGIN_FAILED',
      message: payload?.message || 'Invalid email or password',
      raw: payload,
    });
  }

  // Login response body varies; we don't depend on it. Caller should call getMe()
  // to populate the auth store.
  return null;
}

export function register({ email, password, firstName, lastName, phoneNumber }) {
  return api.post('/auth/register', {
    email, password, firstName, lastName, phoneNumber,
  });
}

export function logout() {
  return api.post('/auth/logout');
}

export function getMe() {
  return api.get('/auth/me');
}
