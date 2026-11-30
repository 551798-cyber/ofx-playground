// Keep the currency and each separator with the preceding part when the line wraps.
export function deliveryLine(money, fee, timing, address) {
  const price=money(fee).replace(/\s+₽$/, '\u00a0₽');
  return [price,timing?.trim(),address?.trim()].filter(Boolean).join('\u00a0· ');
}
