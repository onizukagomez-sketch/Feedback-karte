// Legt Produkt, Preise und Webhook in Stripe an.
// Aufruf: STRIPE_SECRET_KEY=sk_test_... node scripts/stripe-setup.mjs --seat=29 --setup=490 --url=https://www.ihre-domain.at
import Stripe from "stripe";

const arg = (k) => process.argv.find((a) => a.startsWith(`--${k}=`))?.split("=")[1];
const seat = Number(arg("seat"));
const setup = Number(arg("setup") ?? 0);
const url = arg("url");
if (!process.env.STRIPE_SECRET_KEY || !seat || !url) {
  console.error("Bitte STRIPE_SECRET_KEY setzen und --seat=<Euro pro Mitarbeiter/Monat> --url=<Website> angeben.");
  process.exit(1);
}
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);

const product = await stripe.products.create({ name: "Feedback-Karte", description: "Anonymes Kundenfeedback per NFC-Karte, pro Mitarbeiter" });
const seatPrice = await stripe.prices.create({
  product: product.id, currency: "eur", unit_amount: Math.round(seat * 100),
  recurring: { interval: "month" }, tax_behavior: "exclusive", nickname: "Pro Mitarbeiter und Monat",
});
let setupPrice;
if (setup > 0) {
  const p = await stripe.products.create({ name: "Feedback-Karte Einrichtung", description: "Einmalige Einrichtung inkl. NFC-Karten" });
  setupPrice = await stripe.prices.create({ product: p.id, currency: "eur", unit_amount: Math.round(setup * 100), tax_behavior: "exclusive", nickname: "Einrichtung" });
}
const hook = await stripe.webhookEndpoints.create({
  url: `${url.replace(/\/$/, "")}/api/stripe/webhook`,
  enabled_events: [
    "checkout.session.completed", "customer.subscription.created", "customer.subscription.updated",
    "customer.subscription.deleted", "customer.subscription.paused", "customer.subscription.resumed",
  ],
});
console.log(`STRIPE_PRICE_SEAT=${seatPrice.id}`);
if (setupPrice) console.log(`STRIPE_PRICE_SETUP=${setupPrice.id}`);
console.log(`STRIPE_WEBHOOK_SECRET=${hook.secret}`);
