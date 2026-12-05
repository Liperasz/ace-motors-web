import { HttpErrorResponse, HttpHeaders } from '@angular/common/http';
import { DestroyRef } from '@angular/core';
import { Countdown, DEFAULT_RETRY_SECONDS, formatClock, retryAfterSeconds } from './countdown';

describe('countdown helpers', () => {
  function limited(retryAfter?: string): HttpErrorResponse {
    const headers = retryAfter ? new HttpHeaders({ 'Retry-After': retryAfter }) : new HttpHeaders();

    return new HttpErrorResponse({ status: 429, headers });
  }

  it('reads the Retry-After seconds of a 429 and rounds them up', () => {
    expect(retryAfterSeconds(limited('42.2'))).toBe(43);
  });

  it('falls back to the default wait when a 429 has no usable Retry-After', () => {
    expect(retryAfterSeconds(limited())).toBe(DEFAULT_RETRY_SECONDS);
    expect(retryAfterSeconds(limited('soon'))).toBe(DEFAULT_RETRY_SECONDS);
  });

  it('ignores errors that are not a 429', () => {
    expect(retryAfterSeconds(new HttpErrorResponse({ status: 400 }))).toBeNull();
    expect(retryAfterSeconds(new Error('offline'))).toBeNull();
  });

  it('formats seconds as m:ss', () => {
    expect(formatClock(5)).toBe('0:05');
    expect(formatClock(125)).toBe('2:05');
  });

  it('counts down once per second and stops at zero', () => {
    vi.useFakeTimers();

    try {
      const countdown = new Countdown({
        onDestroy: () => () => undefined,
      } as unknown as DestroyRef);

      countdown.start(2);
      expect(countdown.active()).toBe(true);

      vi.advanceTimersByTime(1000);
      expect(countdown.remaining()).toBe(1);

      vi.advanceTimersByTime(1000);
      expect(countdown.active()).toBe(false);
    } finally {
      vi.useRealTimers();
    }
  });
});
