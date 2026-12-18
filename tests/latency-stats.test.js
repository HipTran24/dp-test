import assert from "node:assert/strict";
import test from "node:test";
import { summarizeLatencies } from "../src/latency-stats.js";

test("summarizeLatencies computes p50, p95, and max accurately", () => {
  const samples = Array.from({ length: 20 }, (_, idx) => (idx + 1) * 10);
  const summary = summarizeLatencies(samples);
  assert.equal(summary.count, 20);
  assert.equal(summary.p50Ms, 100);
  assert.equal(summary.p95Ms, 190);
  assert.equal(summary.maxMs, 200);
});
