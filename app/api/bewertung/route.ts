import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/admin";
import { checkFormToken } from "@/lib/formtoken";
import { allow } from "@/lib/ratelimit";

// Nimmt anonyme Bewertungen entgegen. Speichert und protokolliert keine IP-Adresse.
const Body = z.object({
  token: z.string().regex(/^[a-z0-9]{10,32}$/),
  formToken: z.string().max(200),
  overall: z.number().int().min(1).max(5),
  ratings: z.record(z.string().max(80), z.number().int().min(1).max(5)).refine((r) => Object.keys(r).length <= 8),
  occasion: z.string().max(80).nullable().optional(),
  comment: z.string().max(1000).optional().default(""),
  website: z.string().optional().default(""),
});

const fail = (status: number, message: string) => NextResponse.json({ ok: false, message }, { status });

export async function POST(req: NextRequest) {
  if (req.headers.get("content-type")?.split(";")[0] !== "application/json") return fail(415, "Ungültige Anfrage.");
  const raw = await req.text();
  if (raw.length > 8000) return fail(413, "Die Nachricht ist zu lang.");

  let parsed;
  try {
    parsed = Body.safeParse(JSON.parse(raw));
  } catch {
    return fail(400, "Ungültige Anfrage.");
  }
  if (!parsed.success) return fail(400, "Bitte prüfen Sie Ihre Eingaben.");
  const b = parsed.data;

  // Honigtopf-Feld: Menschen sehen es nicht, Bots füllen es aus. Wir tun so, als hätte es geklappt.
  if (b.website) return NextResponse.json({ ok: true });
  if (!checkFormToken(b.token, b.formToken)) {
    return fail(400, "Die Seite ist abgelaufen. Bitte laden Sie sie neu.");
  }

  const ip = (req.headers.get("x-forwarded-for") ?? "").split(",")[0]!.trim() || "unbekannt";
  if (!allow(`${ip}|${b.token}`)) return fail(429, "Sie haben bereits bewertet. Vielen Dank!");

  const { data, error } = await createAdminClient().rpc("submit_review", {
    p_token: b.token,
    p_overall: b.overall,
    p_ratings: b.ratings,
    p_comment: b.comment,
    p_occasion: b.occasion ?? null,
  });
  if (error) return fail(500, "Das hat leider nicht geklappt. Bitte versuchen Sie es später noch einmal.");
  switch (data) {
    case "ok": return NextResponse.json({ ok: true });
    case "rate_limited": return fail(429, "Für diese Karte gab es gerade sehr viele Bewertungen. Bitte versuchen Sie es später.");
    case "card_inactive": return fail(410, "Diese Karte ist derzeit nicht aktiv.");
    default: return fail(400, "Bitte prüfen Sie Ihre Eingaben.");
  }
}
