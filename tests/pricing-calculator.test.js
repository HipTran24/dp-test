import assert from "node:assert/strict";
import test from "node:test";
import { calculateInvoiceTotals } from "../src/pricing-calculator.js";

test("calculateInvoiceTotals applies tier discount and regional tax", () => {
  const quote = calculateInvoiceTotals(100000, "VN");
  assert.equal(quote.discountCents, 12000);
  assert.equal(quote.taxCents, 7040);
  assert.equal(quote.grandTotalCents, 95040);
});
