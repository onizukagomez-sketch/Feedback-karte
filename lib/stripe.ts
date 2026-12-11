import "server-only";
import Stripe from "stripe";
import { serverEnv } from "@/lib/env";
import { createAdminClient } from "@/lib/supabase/admin";
import { PRODUCT_NAME } from "@/lib/brand";

let client: Stripe | null = null;
export function stripe() {
  client ??= new Stripe(serverEnv.stripeSecret(), { appInfo: { name: PRODUCT_NAME } });
  return client;
}

export const stripeConfigured = () => !!process.env.STRIPE_SECRET_KEY && !!process.env.STRIPE_PRICE_SEAT;

/** Überträgt Abo-Daten von Stripe in die Firma. Wird vom Webhook aufgerufen. */
export async function applySubscription(sub: Stripe.Subscription) {
  const admin = createAdminClient();
  const orgId = sub.metadata?.org_id;
  const seatItem = sub.items.data.find((i) => i.price.id === process.env.STRIPE_PRICE_SEAT) ?? sub.items.data[0];
  const periodEnd = seatItem?.current_period_end;
  const update = {
    stripe_customer_id: typeof sub.customer === "string" ? sub.customer : sub.customer.id,
    stripe_subscription_id: sub.id,
    stripe_seat_item_id: seatItem?.id ?? null,
    subscription_status: sub.status,
    current_period_end: periodEnd ? new Date(periodEnd * 1000).toISOString() : null,
  };
  const q = admin.from("organizations").update(update);
  const { error } = orgId ? await q.eq("id", orgId) : await q.eq("stripe_subscription_id", sub.id);
  if (error) throw new Error(error.message);
}

/** Passt die Anzahl der bezahlten Plätze an die aktiven Mitarbeiter an (anteilig abgerechnet). */
export async function syncSeats(orgId: string) {
  if (!stripeConfigured()) return;
  const admin = createAdminClient();
  const { data: org } = await admin.from("organizations").select("stripe_subscription_id, stripe_seat_item_id, subscription_status").eq("id", orgId).single();
  if (!org?.stripe_subscription_id || !org.stripe_seat_item_id || org.subscription_status === "canceled") return;
  const { data: seats } = await admin.rpc("active_seat_count", { p_org: orgId });
  try {
    await stripe().subscriptionItems.update(org.stripe_seat_item_id, {
      quantity: Math.max(1, Number(seats) || 1),
      proration_behavior: "create_prorations",
    });
  } catch (e) {
    console.error("Stripe-Platzanzahl konnte nicht aktualisiert werden", e instanceof Error ? e.message : e);
  }
}
