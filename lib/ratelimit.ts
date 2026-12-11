import "server-only";

// Missbrauchsbremse pro Absender. Läuft nur im Arbeitsspeicher und wird nie gespeichert oder protokolliert.
// Zusätzlich gibt es in der Datenbank eine Bremse pro Karte (submit_review).
const hits = new Map<string, { n: number; reset: number }>();
const WINDOW = 10 * 60 * 1000;
const MAX = 6;

export function allow(key: string): boolean {
  const now = Date.now();
  if (hits.size > 5000) for (const [k, v] of hits) if (v.reset < now) hits.delete(k);
  const e = hits.get(key);
  if (!e || e.reset < now) {
    hits.set(key, { n: 1, reset: now + WINDOW });
    return true;
  }
  e.n += 1;
  return e.n <= MAX;
}
