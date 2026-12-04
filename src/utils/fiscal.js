export function parseFiscalQR(raw) {
  if (!raw || typeof raw !== "string") return null;

  const parts = raw.trim().split("*");

  if (parts.length < 5) return null;

  const [fiscalMemory, receiptNumber, date, time, total] = parts;
  let iso = null;

  if (/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    iso = date;
  } else if (/^\d{2}\.\d{2}\.\d{4}$/.test(date)) {
    const [d, m, y] = date.split(".");
    iso = `${y}-${m}-${d}`;
  }
  const amount = Number(String(total).replace(",", "."));

  if (!iso || Number.isNaN(amount)) return null;

  return { fiscalMemory, receiptNumber, date: iso, time, total: amount };
}
