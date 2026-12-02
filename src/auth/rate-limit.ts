type Attempt = { count: number; resetAt: number };

const WINDOW_MS = 15 * 60 * 1000;
const MAX_FAILURES = 5;

const attempts = new Map<string, Attempt>();

/** True when the caller may try again. Expired windows are discarded. */
export function checkLoginRateLimit(key: string, now: number = Date.now()): boolean {
  const attempt = attempts.get(key);

  if (!attempt) return true;

  if (now >= attempt.resetAt) {
    attempts.delete(key);
    return true;
  }

  return attempt.count < MAX_FAILURES;
}

export function recordLoginFailure(key: string, now: number = Date.now()): void {
  const attempt = attempts.get(key);

  if (!attempt || now >= attempt.resetAt) {
    attempts.set(key, { count: 1, resetAt: now + WINDOW_MS });
    return;
  }

  attempt.count += 1;
}

export function clearLoginFailures(key: string): void {
  attempts.delete(key);
}

/** Test helper: forget every tracked window. */
export function resetLoginRateLimits(): void {
  attempts.clear();
}
