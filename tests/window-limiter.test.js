import assert from "node:assert/strict";
import test from "node:test";
import { SlidingWindowLimiter } from "../src/window-limiter.js";

test("SlidingWindowLimiter enforces strict window boundary without burst leak", () => {
  const limiter = new SlidingWindowLimiter({ windowMs: 1000, limitCount: 2 });
  assert.equal(limiter.allowRequest("svc-a", 100).allowed, true);
  assert.equal(limiter.allowRequest("svc-a", 500).allowed, true);
  assert.equal(limiter.allowRequest("svc-a", 900).allowed, false);
  assert.equal(limiter.allowRequest("svc-a", 1101).allowed, true);
});
