import assert from "node:assert/strict";
import test from "node:test";
import { BoundedRetryQueue } from "../src/retry-queue.js";

test("BoundedRetryQueue schedules exponential backoff and quarantines on maxAttempts", () => {
  const queue = new BoundedRetryQueue({ maxAttempts: 3, baseDelayMs: 200 });
  const first = queue.recordFailure("job-101", "timeout");
  assert.equal(first.status, "RETRY_SCHEDULED");
  assert.equal(first.nextDelayMs, 200);

  const second = queue.recordFailure("job-101", "timeout");
  assert.equal(second.nextDelayMs, 400);

  const third = queue.recordFailure("job-101", "timeout");
  assert.equal(third.status, "QUARANTINED");
  assert.equal(queue.quarantined.size, 1);
});
