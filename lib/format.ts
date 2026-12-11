export const MIN_REVIEWS = 5;

const MONTHS = ["Jänner", "Februar", "März", "April", "Mai", "Juni", "Juli", "August", "September", "Oktober", "November", "Dezember"];

export const f1 = (v: number | null | undefined) =>
  v == null || Number.isNaN(v) ? "–" : v.toFixed(1).replace(".", ",");

export const monthLabel = (iso: string) => {
  const [y, m] = iso.split("-").map(Number);
  return `${MONTHS[m - 1]} ${y}`;
};

export const monthShort = (iso: string) => monthLabel(iso).slice(0, 3);

export const avg = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : NaN);

/** Erster Tag des Monats, n Monate vor dem aktuellen (Wiener Zeit), als YYYY-MM-DD */
export function monthStart(offset = 0, from = new Date()): string {
  const vienna = new Date(from.toLocaleString("en-US", { timeZone: "Europe/Vienna" }));
  const d = new Date(Date.UTC(vienna.getFullYear(), vienna.getMonth() - offset, 1));
  return d.toISOString().slice(0, 10);
}

export const PERIODS = [
  { key: "3", label: "Letzte 3 Monate", months: 3 },
  { key: "6", label: "Letzte 6 Monate", months: 6 },
  { key: "12", label: "Letzte 12 Monate", months: 12 },
  { key: "alle", label: "Gesamter Zeitraum", months: 600 },
] as const;

export function periodRange(key: string | undefined) {
  const p = PERIODS.find((x) => x.key === key) ?? PERIODS[1];
  return { ...p, from: monthStart(p.months - 1), to: monthStart(0) };
}

/** Farbskala wie im Prototyp: Bordeaux (schwach) über Sand zu Petrol (stark) */
export function heat(v: number | null | undefined): string {
  if (v == null || Number.isNaN(v)) return "transparent";
  const t = Math.max(0, Math.min(1, (v - 2) / 2.8));
  return t < 0.5
    ? `color-mix(in srgb, #e3d7bd ${Math.round(t * 200)}%, #b8707a)`
    : `color-mix(in srgb, #6f9a9c ${Math.round((t - 0.5) * 200)}%, #e3d7bd)`;
}

export const initials = (name: string) =>
  name.split(/\s+/).filter(Boolean).slice(0, 2).map((s) => s[0]!.toUpperCase()).join("");
