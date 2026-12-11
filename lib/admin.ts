import "server-only";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

/** Nur für den Betreiber der Plattform (E-Mails in PLATFORM_ADMIN_EMAILS, durch Komma getrennt). Andere sehen 404. */
export async function requirePlatformAdmin() {
  const allowed = (process.env.PLATFORM_ADMIN_EMAILS ?? "")
    .split(",").map((s) => s.trim().toLowerCase()).filter(Boolean);
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  const email = data.user?.email?.toLowerCase();
  if (!email || !data.user?.email_confirmed_at || !allowed.includes(email)) notFound();
  return data.user;
}
