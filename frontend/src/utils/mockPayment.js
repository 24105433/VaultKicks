import { delay } from './delay.js';

export async function simulatePayment(outcome = null) {
  await delay(1500);
  if (outcome) {
    if (outcome === 'SUCCESS') {
      return { status: outcome, reference: `MOCK-${Date.now()}` };
    }
    if (outcome === 'FAILED') {
      return { status: outcome, reason: 'Insufficient funds (simulated)' };
    }
    return { status: outcome };
  }
  const r = Math.random();
  if (r < 0.7) return { status: 'SUCCESS', reference: `MOCK-${Date.now()}` };
  if (r < 0.9) return { status: 'FAILED', reason: 'Insufficient funds (simulated)' };
  return { status: 'PENDING' };
}
