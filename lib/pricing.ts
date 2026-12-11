// Preise (netto, pro Monat). Pakete "bis X Mitarbeiter", ab dem 16. Mitarbeiter je 45 € zusätzlich.
export const PACKAGES = [
  { upTo: 1, price: 79 },
  { upTo: 4, price: 279 },
  { upTo: 10, price: 629 },
  { upTo: 15, price: 769 },
] as const;
export const EXTRA_SEAT = 45;
export const SETUP_SMALL = 199; // bis 10 Mitarbeiter
export const SETUP_LARGE = 399; // ab 11 Mitarbeitern
export const SETUP_LARGE_FROM = 11;

export function monthlyPrice(seats: number): number {
  const n = Math.max(1, Math.floor(seats));
  const pkg = PACKAGES.find((p) => n <= p.upTo);
  if (pkg) return pkg.price;
  const last = PACKAGES[PACKAGES.length - 1]!;
  return last.price + (n - last.upTo) * EXTRA_SEAT;
}

export const setupPrice = (seats: number) => (seats >= SETUP_LARGE_FROM ? SETUP_LARGE : SETUP_SMALL);

/**
 * Stripe-Staffel ("graduated"): beim Erreichen einer Stufe kommt einmal der Aufpreis dazu.
 * Ergibt genau die Paketpreise oben.
 */
export function stripeTiers() {
  const tiers: { up_to: number | "inf"; flat_amount?: number; unit_amount?: number }[] = [];
  let prev = 0;
  for (const p of PACKAGES) {
    tiers.push({ up_to: p.upTo, flat_amount: (p.price - prev) * 100, unit_amount: 0 });
    prev = p.price;
  }
  tiers.push({ up_to: "inf", unit_amount: EXTRA_SEAT * 100 });
  return tiers;
}
