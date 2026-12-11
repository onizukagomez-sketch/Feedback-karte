// Zentrale Stelle für Umgebungsvariablen. Fehlt etwas, gibt es eine klare Fehlermeldung.
function need(name: string, value: string | undefined): string {
  if (!value) throw new Error(`Umgebungsvariable ${name} fehlt. Siehe README, Abschnitt "Einrichtung".`);
  return value;
}

export const publicEnv = {
  supabaseUrl: () => need("NEXT_PUBLIC_SUPABASE_URL", process.env.NEXT_PUBLIC_SUPABASE_URL),
  supabaseKey: () => need("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY),
  siteUrl: () => (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, ""),
};

export const serverEnv = {
  supabaseSecret: () => need("SUPABASE_SECRET_KEY", process.env.SUPABASE_SECRET_KEY),
  formSecret: () => need("FORM_SECRET", process.env.FORM_SECRET),
  stripeSecret: () => need("STRIPE_SECRET_KEY", process.env.STRIPE_SECRET_KEY),
  stripeWebhookSecret: () => need("STRIPE_WEBHOOK_SECRET", process.env.STRIPE_WEBHOOK_SECRET),
  stripePriceSeat: () => need("STRIPE_PRICE_SEAT", process.env.STRIPE_PRICE_SEAT),
  stripePriceSetup: () => process.env.STRIPE_PRICE_SETUP || "",
  stripePriceSetupLarge: () => process.env.STRIPE_PRICE_SETUP_LARGE || process.env.STRIPE_PRICE_SETUP || "",
};
