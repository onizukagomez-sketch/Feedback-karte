import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { IndustryTemplate, Organization } from "@/lib/types";

/** Angemeldeter Manager, seine Firma und deren Branchenvorlage. Leitet sonst zum Login bzw. zur Einrichtung. */
export const getManager = cache(async () => {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  const user = auth.user;
  if (!user) redirect("/login");

  const { data: membership } = await supabase
    .from("memberships")
    .select("org_id, role")
    .eq("user_id", user.id)
    .order("created_at")
    .limit(1)
    .maybeSingle();
  if (!membership) redirect("/onboarding");

  const { data: org } = await supabase.from("organizations").select("*").eq("id", membership.org_id).single<Organization>();
  if (!org) redirect("/onboarding");
  const { data: tpl } = await supabase
    .from("industry_templates")
    .select("*")
    .eq("key", org.industry_key)
    .single<IndustryTemplate>();
  if (!tpl) throw new Error("Branchenvorlage fehlt");

  return { supabase, user, org, tpl, isOwner: membership.role === "owner" };
});

export function canCollect(org: Organization) {
  return (
    !!org.consent_confirmed_at &&
    (org.is_pilot || ["active", "trialing", "past_due"].includes(org.subscription_status))
  );
}

export function logoUrl(path: string | null) {
  if (!path) return null;
  return `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/logos/${path}`;
}
