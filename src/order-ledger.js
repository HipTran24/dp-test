export function validateOrderDraft(draft) {
  if (!draft || typeof draft !== "object") {
    throw new TypeError("Order draft object is required");
  }
  const customerCode = String(draft.customerCode ?? "").trim();
  if (!customerCode) {
    throw new RangeError("customerCode must not be empty");
  }
  if (!Array.isArray(draft.lines) || draft.lines.length === 0) {
    throw new RangeError("Order must include at least one line item");
  }

  let subtotalCents = 0;
  const normalizedLines = draft.lines.map((line, index) => {
    const sku = String(line?.sku ?? "").trim();
    const quantity = Number(line?.quantity ?? 0);
    const unitCents = Number(line?.unitCents ?? -1);
    if (!sku || !Number.isInteger(quantity) || quantity <= 0 || !Number.isInteger(unitCents) || unitCents < 0) {
      throw new RangeError(`Invalid line item at index ${index}`);
    }
    const lineTotalCents = quantity * unitCents;
    subtotalCents += lineTotalCents;
    return { sku, quantity, unitCents, lineTotalCents };
  });

  return {
    customerCode,
    currency: String(draft.currency ?? "USD").toUpperCase(),
    lineCount: normalizedLines.length,
    subtotalCents,
    lines: normalizedLines,
  };
}
