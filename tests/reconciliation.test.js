import assert from "node:assert/strict";
import test from "node:test";
import { reconcileOrders } from "../src/reconciliation.js";

test("reconcileOrders matches draft order totals with pricing rules", () => {
  const result = reconcileOrders(
    [
      {
        orderId: "ORD-1",
        customerCode: "CUST-1",
        currency: "usd",
        regionCode: "VN",
        lines: [{ sku: "PLAN-PRO", quantity: 2, unitCents: 30000 }],
      },
    ],
    [{ orderId: "ORD-1", currency: "USD", settledCents: 60264 }],
  );

  // 60000 - 7% discount (4200) = 55800; + 8% VAT (4464) = 60264
  assert.equal(result.matchedCount, 1);
  assert.equal(result.discrepancyCount, 0);
  assert.equal(result.matchRatePct, 100);
  assert.equal(result.alertTriggered, false);
});

test("reconcileOrders flags amount mismatch, currency mismatch, missing records and duplicates", () => {
  const result = reconcileOrders(
    [
      { orderId: "ORD-1", currency: "USD", totalCents: 1000 },
      { orderId: "ORD-1", currency: "USD", totalCents: 1000 },
      { orderId: "ORD-2", currency: "USD", totalCents: 2000 },
      { orderId: "ORD-3", currency: "USD", totalCents: 3000 },
    ],
    [
      { orderId: "ORD-1", currency: "USD", settledCents: 950 },
      { orderId: "ORD-2", currency: "VND", settledCents: 2000 },
      { orderId: "ORD-4", currency: "USD", settledCents: 500 },
      { orderId: "ORD-4", currency: "USD", settledCents: 500 },
    ],
    { maxDiscrepancyRatePct: 10, minAlertDiscrepancies: 1 },
  );

  const types = result.discrepancies.map((d) => `${d.orderId}:${d.type}`);
  assert.deepEqual(types, [
    "ORD-1:DUPLICATE_LEDGER_ID",
    "ORD-4:DUPLICATE_SETTLED_ID",
    "ORD-1:AMOUNT_MISMATCH",
    "ORD-2:CURRENCY_MISMATCH",
    "ORD-3:MISSING_SETTLEMENT",
    "ORD-4:MISSING_LEDGER",
  ]);
  assert.equal(result.matchedCount, 0);
  assert.equal(result.alertTriggered, true);
  assert.equal(result.discrepancies.find((d) => d.type === "AMOUNT_MISMATCH").deltaCents, -50);
});

test("reconcileOrders handles empty batches and validates inputs", () => {
  const empty = reconcileOrders([], []);
  assert.equal(empty.matchRatePct, 100);
  assert.equal(empty.discrepancyCount, 0);
  assert.equal(empty.alertTriggered, false);

  assert.throws(() => reconcileOrders(null, []), TypeError);
  assert.throws(() => reconcileOrders([{ orderId: "", totalCents: 100 }], []), RangeError);
  assert.throws(() => reconcileOrders([{ orderId: "ORD-1", totalCents: -1 }], []), RangeError);
  assert.throws(() => reconcileOrders([], [{ orderId: "ORD-1", settledCents: 1.5 }]), RangeError);
  assert.throws(() => reconcileOrders([], [], { maxDiscrepancyRatePct: 120 }), RangeError);
});
