"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getManager } from "@/lib/context";
import { publicEnv, serverEnv } from "@/lib/env";
import { createAdminClient } from "@/lib/supabase/admin";
import { stripe, stripeConfigured } from "@/lib/stripe";
import { SETUP_LARGE_FROM } from "@/lib/pricing";

export type State = { error?: string; ok?: string } | undefined;

const COLORS = ["#c9a96e", "#8c2f39", "#2f5d62", "#5b6b8c", "#16181d", "#7a5c3e"];

export async function saveOrganization(_: State, fd: FormData): Promise<State> {
  const { supabase, org, isOwner } = await getManager();
  if (!isOwner) return { error: "Nur der Inhaber kann das ändern." };
  const p = z.object({
    name: z.string().trim().min(2).max(120),
    brand_color: z.string().refine((c) => COLORS.includes(c)),
    industry_key: z.string().regex(/^[a-z_]+$/),
  }).safeParse(Object.fromEntries(fd));
  if (!p.success) return { error: "Bitte die Eingaben prüfen." };
  const { error } = await supabase.from("organizations").update(p.data).eq("id", org.id);
  if (error) return { error: "Speichern fehlgeschlagen." };
  revalidatePath("/dashboard", "layout");
  return { ok: "Gespeichert." };
}

export async function uploadLogo(_: State, fd: FormData): Promise<State> {
  const { supabase, org, isOwner } = await getManager();
  if (!isOwner) return { error: "Nur der Inhaber kann das ändern." };
  const file = fd.get("logo");
  if (!(file instanceof File) || file.size === 0) return { error: "Bitte eine Datei wählen." };
  const ext = { "image/png": "png", "image/jpeg": "jpg", "image/webp": "webp" }[file.type];
  if (!ext) return { error: "Bitte PNG, JPG oder WebP verwenden." };
  if (file.size > 512 * 1024) return { error: "Das Logo darf höchstens 512 KB groß sein." };
  const path = `${org.id}/logo-${Date.now()}.${ext}`;
  const { error } = await supabase.storage.from("logos").upload(path, file, { contentType: file.type, upsert: false });
  if (error) return { error: "Hochladen fehlgeschlagen." };
  if (org.logo_path) await supabase.storage.from("logos").remove([org.logo_path]);
  await supabase.from("organizations").update({ logo_path: path }).eq("id", org.id);
  revalidatePath("/dashboard", "layout");
  return { ok: "Logo gespeichert." };
}

export async function removeLogo() {
  const { supabase, org, isOwner } = await getManager();
  if (!isOwner || !org.logo_path) return;
  await supabase.storage.from("logos").remove([org.logo_path]);
  await supabase.from("organizations").update({ logo_path: null }).eq("id", org.id);
  revalidatePath("/dashboard", "layout");
}

export async function confirmConsent(_: State, fd: FormData): Promise<State> {
  const { supabase, org, isOwner } = await getManager();
  if (!isOwner) return { error: "Nur der Inhaber kann das bestätigen." };
  const basis = z.enum(["betriebsvereinbarung", "einzelzustimmung"]).safeParse(fd.get("basis"));
  if (!basis.success || fd.get("confirm") !== "on") return { error: "Bitte Grundlage wählen und bestätigen." };
  const { error } = await supabase.rpc("confirm_consent", { p_org: org.id, p_basis: basis.data });
  if (error) return { error: "Bestätigung fehlgeschlagen." };
  revalidatePath("/dashboard", "layout");
  return { ok: "Bestätigt." };
}

export async function inviteManager(_: State, fd: FormData): Promise<State> {
  const { org, isOwner } = await getManager();
  if (!isOwner) return { error: "Nur der Inhaber kann einladen." };
  const email = z.email().safeParse(fd.get("email"));
  if (!email.success) return { error: "Bitte eine gültige E-Mail-Adresse eingeben." };
  const admin = createAdminClient();
  const { data, error } = await admin.auth.admin.inviteUserByEmail(email.data, {
    redirectTo: `${publicEnv.siteUrl()}/auth/confirm?next=/passwort-neu`,
  });
  if (error || !data.user) return { error: "Einladung nicht möglich. Hat die Person schon ein Konto? Dann bitte melden, wir verknüpfen es." };
  await admin.from("memberships").insert({ org_id: org.id, user_id: data.user.id, role: "manager" });
  revalidatePath("/dashboard/einstellungen");
  return { ok: `Einladung an ${email.data} verschickt.` };
}

export async function removeManager(fd: FormData) {
  const { org, isOwner, user } = await getManager();
  const id = z.uuid().parse(fd.get("user_id"));
  if (!isOwner || id === user.id) return;
  await createAdminClient().from("memberships").delete().eq("org_id", org.id).eq("user_id", id).eq("role", "manager");
  revalidatePath("/dashboard/einstellungen");
}

export async function startCheckout() {
  const { org, user, isOwner, supabase } = await getManager();
  if (!isOwner || !stripeConfigured()) return;
  const admin = createAdminClient();
  let customer = org.stripe_customer_id;
  if (!customer) {
    const c = await stripe().customers.create({
      name: org.name,
      email: user.email,
      preferred_locales: ["de"],
      metadata: { org_id: org.id },
    });
    customer = c.id;
    await admin.from("organizations").update({ stripe_customer_id: customer }).eq("id", org.id);
  }
  const { count } = await supabase.from("employees").select("id", { count: "exact", head: true }).eq("active", true);
  const seats = Math.max(1, count ?? 1);
  const setup = seats >= SETUP_LARGE_FROM ? serverEnv.stripePriceSetupLarge() : serverEnv.stripePriceSetup();
  const session = await stripe().checkout.sessions.create({
    mode: "subscription",
    customer,
    client_reference_id: org.id,
    locale: "de",
    line_items: [
      { price: serverEnv.stripePriceSeat(), quantity: seats },
      ...(setup ? [{ price: setup, quantity: 1 }] : []),
    ],
    subscription_data: { metadata: { org_id: org.id } },
    billing_address_collection: "required",
    tax_id_collection: { enabled: true },
    customer_update: { name: "auto", address: "auto" },
    automatic_tax: { enabled: process.env.STRIPE_AUTOMATIC_TAX === "1" },
    success_url: `${publicEnv.siteUrl()}/dashboard/einstellungen?abo=ok#abo`,
    cancel_url: `${publicEnv.siteUrl()}/dashboard/einstellungen#abo`,
  });
  redirect(session.url!);
}

export async function openPortal() {
  const { org, isOwner } = await getManager();
  if (!isOwner || !org.stripe_customer_id || !stripeConfigured()) return;
  const s = await stripe().billingPortal.sessions.create({
    customer: org.stripe_customer_id,
    return_url: `${publicEnv.siteUrl()}/dashboard/einstellungen#abo`,
    locale: "de",
  });
  redirect(s.url);
}
