/** Money is always a whole number of won. Formatting happens only when it is shown. */

export const MAX_KRW = 100_000_000;

/** Commas in every language, the way amounts are printed on receipts in Korea. */
const number = new Intl.NumberFormat("en-US");

export function formatKrw(amount: number): string {
  return `₩${number.format(amount)}`;
}

/** "₩12.5K". For chart axes, where space is short. Languages differ in the unit they count in. */
export function formatKrwCompact(amount: number, unit = { size: 1_000, label: "K" }): string {
  if (amount < 10_000) return formatKrw(amount);
  return `₩${number.format(Math.round(amount / 100) / (unit.size / 100))}${unit.label}`;
}

/** Reads what a person types: "12500", "12,500", "₩12,500", "12500원". Null if it isn't whole won. */
export function parseKrw(input: string): number | null {
  const cleaned = input.replace(/[₩원,\s]/g, "");
  if (!/^\d+$/.test(cleaned)) return null;
  const amount = Number(cleaned);
  return Number.isSafeInteger(amount) ? amount : null;
}
