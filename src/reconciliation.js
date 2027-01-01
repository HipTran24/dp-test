import { validateOrderDraft } from "./order-ledger.js";
import { calculateInvoiceTotals } from "./pricing-calculator.js";

function normalizeOrderId(entry, label) {
  const orderId = String(entry?.orderId ?? "").trim();
  if (!orderId) {
    throw new RangeError(`${label} entry must include a non-empty orderId`);
  }
  return orderId;
}

function resolveExpectedOrder(entry) {
  if (Array.isArray(entry.lines)) {
    const validated = validateOrderDraft(entry);
    const totals = calculateInvoiceTotals(validated.subtotalCents, entry.regionCode ?? "VN");
    return {
      currency: validated.currency,
      totalCents: totals.grandTotalCents,
    };
  }
  const totalCents = Number(entry.totalCents);
  if (!Number.isInteger(totalCents) || totalCents < 0) {
    throw new RangeError(`Ledger entry ${entry.orderId} requires a non-negative integer totalCents or lines`);
  }
  return {
    currency: String(entry.currency ?? "USD").toUpperCase(),
    totalCents,
  };
}

/**
 * Reconciles ledger order records against settled payment records in batch.
 * Detects duplicates, missing counterparts, currency mismatches, and amount discrepancies.
 */
export function reconcileOrders(ledgerEntries, settledEntries, options = {}) {
  if (!Array.isArray(ledgerEntries) || !Array.isArray(settledEntries)) {
    throw new TypeError("ledgerEntries and settledEntries must be arrays");
  }

  const maxDiscrepancyRatePct = options.maxDiscrepancyRatePct ?? 5;
  const minAlertDiscrepancies = options.minAlertDiscrepancies ?? 1;
  if (typeof maxDiscrepancyRatePct !== "number" || maxDiscrepancyRatePct < 0 || maxDiscrepancyRatePct > 100) {
    throw new RangeError("maxDiscrepancyRatePct must be between 0 and 100");
  }
  if (!Number.isInteger(minAlertDiscrepancies) || minAlertDiscrepancies < 1) {
    throw new RangeError("minAlertDiscrepancies must be a positive integer");
  }

  const discrepancies = [];
  const ledgerById = new Map();
  const settledById = new Map();

  for (const raw of ledgerEntries) {
    const orderId = normalizeOrderId(raw, "Ledger");
    if (ledgerById.has(orderId)) {
      discrepancies.push({ orderId, type: "DUPLICATE_LEDGER_ID", detail: "Order appears more than once in ledger" });
      continue;
    }
    const expected = resolveExpectedOrder({ ...raw, orderId });
    ledgerById.set(orderId, expected);
  }

  for (const raw of settledEntries) {
    const orderId = normalizeOrderId(raw, "Settled");
    if (settledById.has(orderId)) {
      discrepancies.push({ orderId, type: "DUPLICATE_SETTLED_ID", detail: "Order appears more than once in settlements" });
      continue;
    }
    const settledCents = Number(raw.settledCents);
    if (!Number.isInteger(settledCents) || settledCents < 0) {
      throw new RangeError(`Settled entry ${orderId} requires a non-negative integer settledCents`);
    }
    settledById.set(orderId, {
      currency: String(raw.currency ?? "USD").toUpperCase(),
      settledCents,
    });
  }

  let matchedCount = 0;

  for (const [orderId, expected] of ledgerById.entries()) {
    const settled = settledById.get(orderId);
    if (!settled) {
      discrepancies.push({
        orderId,
        type: "MISSING_SETTLEMENT",
        expectedCents: expected.totalCents,
        currency: expected.currency,
      });
      continue;
    }
    if (settled.currency !== expected.currency) {
      discrepancies.push({
        orderId,
        type: "CURRENCY_MISMATCH",
        expectedCurrency: expected.currency,
        settledCurrency: settled.currency,
      });
      continue;
    }
    if (settled.settledCents !== expected.totalCents) {
      discrepancies.push({
        orderId,
        type: "AMOUNT_MISMATCH",
        expectedCents: expected.totalCents,
        settledCents: settled.settledCents,
        deltaCents: settled.settledCents - expected.totalCents,
        currency: expected.currency,
      });
      continue;
    }
    matchedCount += 1;
  }

  for (const [orderId, settled] of settledById.entries()) {
    if (!ledgerById.has(orderId)) {
      discrepancies.push({
        orderId,
        type: "MISSING_LEDGER",
        settledCents: settled.settledCents,
        currency: settled.currency,
      });
    }
  }

  const totalUniqueOrders = new Set([...ledgerById.keys(), ...settledById.keys()]).size;
  const matchRatePct = totalUniqueOrders === 0
    ? 100
    : Number(((matchedCount / totalUniqueOrders) * 100).toFixed(2));
  const discrepancyRatePct = Number((100 - matchRatePct).toFixed(2));
  const alertTriggered = discrepancies.length >= minAlertDiscrepancies && discrepancyRatePct > maxDiscrepancyRatePct;

  return {
    totalLedgerCount: ledgerEntries.length,
    totalSettledCount: settledEntries.length,
    totalUniqueOrders,
    matchedCount,
    discrepancyCount: discrepancies.length,
    matchRatePct,
    discrepancyRatePct,
    alertTriggered,
    discrepancies,
  };
}
