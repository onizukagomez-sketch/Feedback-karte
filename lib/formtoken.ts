import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { serverEnv } from "@/lib/env";

// Einfacher Schutz gegen Bots: das Formular bekommt beim Laden einen signierten Zeitstempel.
// Abgesendet werden darf frühestens nach 3 Sekunden und höchstens 6 Stunden später.
const sign = (card: string, ts: number) =>
  createHmac("sha256", serverEnv.formSecret()).update(`${card}.${ts}`).digest("base64url");

export function issueFormToken(card: string) {
  const ts = Date.now();
  return `${ts}.${sign(card, ts)}`;
}

export function checkFormToken(card: string, token: string): boolean {
  const [tsRaw, sig] = token.split(".");
  const ts = Number(tsRaw);
  if (!Number.isFinite(ts) || !sig) return false;
  const age = Date.now() - ts;
  if (age < 3000 || age > 6 * 3600 * 1000) return false;
  const expected = Buffer.from(sign(card, ts));
  const given = Buffer.from(sig);
  return expected.length === given.length && timingSafeEqual(expected, given);
}
