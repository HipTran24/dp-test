export class BoundedRetryQueue {
  constructor({ maxAttempts = 4, baseDelayMs = 250 } = {}) {
    if (!Number.isInteger(maxAttempts) || maxAttempts < 1) {
      throw new RangeError("maxAttempts must be at least 1");
    }
    this.maxAttempts = maxAttempts;
    this.baseDelayMs = baseDelayMs;
    this.pending = new Map();
    this.quarantined = new Map();
  }

  recordFailure(jobId, reason) {
    const key = String(jobId ?? "").trim();
    if (!key) throw new RangeError("jobId must not be empty");

    const prev = this.pending.get(key) ?? { attempts: 0 };
    const attempts = prev.attempts + 1;
    const summary = String(reason ?? "upstream_error");

    if (attempts >= this.maxAttempts) {
      this.pending.delete(key);
      const deadEntry = { jobId: key, attempts, lastReason: summary, status: "QUARANTINED" };
      this.quarantined.set(key, deadEntry);
      return deadEntry;
    }

    const nextDelayMs = this.baseDelayMs * (2 ** (attempts - 1));
    const retryEntry = { jobId: key, attempts, nextDelayMs, lastReason: summary, status: "RETRY_SCHEDULED" };
    this.pending.set(key, retryEntry);
    return retryEntry;
  }

  acknowledgeSuccess(jobId) {
    const key = String(jobId ?? "").trim();
    this.pending.delete(key);
    this.quarantined.delete(key);
  }
}
