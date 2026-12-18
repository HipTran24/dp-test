export class SlidingWindowLimiter {
  constructor({ windowMs = 60000, limitCount = 60 } = {}) {
    this.windowMs = windowMs;
    this.limitCount = limitCount;
    this.hitsByClient = new Map();
  }

  allowRequest(clientKey, nowMs) {
    const key = String(clientKey ?? "").trim();
    if (!key) throw new RangeError("clientKey is required");
    const cutoff = nowMs - this.windowMs;
    const history = (this.hitsByClient.get(key) ?? []).filter((stamp) => stamp > cutoff);
    if (history.length >= this.limitCount) {
      this.hitsByClient.set(key, history);
      return { allowed: false, remaining: 0 };
    }
    history.push(nowMs);
    this.hitsByClient.set(key, history);
    return { allowed: true, remaining: this.limitCount - history.length };
  }
}
