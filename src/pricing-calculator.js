const REGION_TAX_BPS = {
  VN: 800,
  SG: 900,
  US: 650,
};

export function calculateInvoiceTotals(subtotalCents, regionCode = "VN") {
  if (!Number.isInteger(subtotalCents) || subtotalCents < 0) {
    throw new RangeError("subtotalCents must be a non-negative integer");
  }
  const discountBps = subtotalCents >= 100000 ? 1200 : subtotalCents >= 50000 ? 700 : 0;
  const discountCents = Math.floor((subtotalCents * discountBps) / 10000);
  const discountedSubtotalCents = subtotalCents - discountCents;
  const taxBps = REGION_TAX_BPS[String(regionCode).toUpperCase()] ?? 0;
  const taxCents = Math.round((discountedSubtotalCents * taxBps) / 10000);

  return {
    subtotalCents,
    discountBps,
    discountCents,
    taxBps,
    taxCents,
    grandTotalCents: discountedSubtotalCents + taxCents,
  };
}
