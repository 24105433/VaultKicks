import { api } from './client.js';

export function submitProblemReport(payload) {
  return api.post('/support/problem-report', payload);
}
