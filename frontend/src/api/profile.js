import { api } from './client.js';

export function updateProfile(payload) {
  return api.put('/auth/me', payload);
}

export function changePassword(currentPassword, newPassword) {
  return api.post('/auth/change-password', { currentPassword, newPassword });
}
