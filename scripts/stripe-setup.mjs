// Legt Produkt, Paketpreise, Einrichtungsgebühren und Webhook in Stripe an.
// Aufruf: STRIPE_SECRET_KEY=sk_test_... node scripts/stripe-setup.mjs --url=https://www.ihre-domain.at
// Preise stehen in lib/pricing.ts und werden hier gleich übernommen.
import Stripe from "stripe";

// Gleiche Werte wie lib/pricing.ts
const PACKAGES = [{ upTo: 1, price: 79 }, { upTo: 4, price: 279 }, { upTo: 10, price: 629 }, { upTo: 15, price: 769 }];
const EXTRA_SEAT = 45, SETUP_SMALL = 199, SETUP_LARGE = 399;

const url = process.argv.find((a) => a.startsWith("--url="))?.split("=")[1];
if (!process.env.STRIPE_SECRET_KEY || !url) {
  console.error("Bitte STRIPE_SECRET_KEY setzen und --url=<Website> angeben.");
  process.exit(1);
}
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);

let prev = 0;
const tiers = PACKAGES.map((p) => { const t = { up_to: p.upTo, flat_amount: (p.price - prev) * 100, unit_amount: 0 }; prev = p.price; return t; });
tiers.push({ up_to: "inf", unit_amount: EXTRA_SEAT * 100 });

const product = await stripe.products.create({ name: "Feedback-Karte", description: "Anonymes Kundenfeedback per NFC-Karte. Paket nach Anzahl Mitarbeiter." });
const seat = await stripe.prices.create({
  product: product.id, currency: "eur", recurring: { interval: "month", usage_type: "licensed" },
  billing_scheme: "tiered", tiers_mode: "graduated", tiers, tax_behavior: "exclusive", nickname: "Monatspaket nach Mitarbeitern",
});
const setupProduct = await stripe.products.create({ name: "Feedback-Karte Einrichtung", description: "Einmalige Einrichtung" });
const small = await stripe.prices.create({ product: setupProduct.id, currency: "eur", unit_amount: SETUP_SMALL * 100, tax_behavior: "exclusive", nickname: "Einrichtung bis 10 Mitarbeiter" });
const large = await stripe.prices.create({ product: setupProduct.id, currency: "eur", unit_amount: SETUP_LARGE * 100, tax_behavior: "exclusive", nickname: "Einrichtung ab 11 Mitarbeitern" });
const hook = await stripe.webhookEndpoints.create({
  url: `${url.replace(/\/$/, "")}/api/stripe/webhook`,
  enabled_events: [
    "checkout.session.completed", "customer.subscription.created", "customer.subscription.updated",
    "customer.subscription.deleted", "customer.subscription.paused", "customer.subscription.resumed",
  ],
});
console.log(`STRIPE_PRICE_SEAT=${seat.id}`);
console.log(`STRIPE_PRICE_SETUP=${small.id}`);
console.log(`STRIPE_PRICE_SETUP_LARGE=${large.id}`);
console.log(`STRIPE_WEBHOOK_SECRET=${hook.secret}`);
