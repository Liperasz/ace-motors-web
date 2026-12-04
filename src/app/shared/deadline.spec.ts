import { paymentDeadline, remainingMs } from './deadline';

const createdAt = '2026-12-04T12:00:00Z';
const createdMs = Date.parse(createdAt);
const MINUTE = 60_000;

describe('deadline', () => {
  it('sets the deadline one hour after the order creation', () => {
    expect(paymentDeadline(createdAt).toISOString()).toBe('2026-12-04T13:00:00.000Z');
  });

  it('returns the time left while inside the window', () => {
    expect(remainingMs(createdAt, createdMs + 30 * MINUTE)).toBe(30 * MINUTE);
  });

  it('never goes below zero once the window has passed', () => {
    expect(remainingMs(createdAt, createdMs + 120 * MINUTE)).toBe(0);
  });
});
