import "server-only";
import { createClient } from "@supabase/supabase-js";
import { publicEnv, serverEnv } from "@/lib/env";

// Nur auf dem Server: umgeht RLS. Ausschließlich für Bewertungsformular, Stripe-Webhook und Einladungen.
export function createAdminClient() {
  return createClient(publicEnv.supabaseUrl(), serverEnv.supabaseSecret(), {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
