import assert from "node:assert/strict";
import test from "node:test";
import { validateOrderDraft } from "../src/order-ledger.js";

test("validateOrderDraft computes subtotal and normalizes valid lines", () => {
  const result = validateOrderDraft({
    customerCode: "CUST-101",
    currency: "usd",
    lines: [
      { sku: "PLAN-PRO", quantity: 2, unitCents: 4500 },
      { sku: "ADDON-AI", quantity: 1, unitCents: 1500 },
    ],
  });
  assert.equal(result.subtotalCents, 10500);
  assert.equal(result.currency, "USD");
  assert.equal(result.lineCount, 2);
});

test("validateOrderDraft rejects zero quantity or missing customerCode", () => {
  assert.throws(() => validateOrderDraft({ customerCode: "", lines: [{ sku: "A", quantity: 1, unitCents: 100 }] }));
  assert.throws(() => validateOrderDraft({ customerCode: "C1", lines: [{ sku: "A", quantity: 0, unitCents: 100 }] }));
});
