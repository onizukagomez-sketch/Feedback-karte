"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requirePlatformAdmin } from "@/lib/admin";
import { createAdminClient } from "@/lib/supabase/admin";
import { publicEnv } from "@/lib/env";

export type State = { error?: string; ok?: string } | undefined;

const NewPilot = z.object({
  name: z.string().trim().min(2, "Firmenname fehlt.").max(120),
  industry: z.string().regex(/^[a-z_]+$/),
  location: z.string().trim().min(1, "Standort fehlt.").max(80),
  email: z.email("Bitte eine gültige E-Mail-Adresse eingeben."),
});

/** Legt eine Firma als kostenlosen Pilotkunden an und lädt die Geschäftsführung per E-Mail ein. */
export async function createPilot(_: State, fd: FormData): Promise<State> {
  await requirePlatformAdmin();
  const p = NewPilot.safeParse(Object.fromEntries(fd));
  if (!p.success) return { error: p.error.issues[0]!.message };
  const admin = createAdminClient();

  const { data: invited, error: invErr } = await admin.auth.admin.inviteUserByEmail(p.data.email, {
    redirectTo: `${publicEnv.siteUrl()}/auth/confirm?next=/passwort-neu`,
  });
  if (invErr || !invited.user) return { error: "Einladung nicht möglich. Hat diese E-Mail schon ein Konto?" };

  const { data: org, error } = await admin
    .from("organizations")
    .insert({ name: p.data.name, industry_key: p.data.industry, is_pilot: true })
    .select("id")
    .single();
  if (error || !org) return { error: "Firma konnte nicht angelegt werden." };
  await admin.from("memberships").insert({ org_id: org.id, user_id: invited.user.id, role: "owner" });
  await admin.from("locations").insert({ org_id: org.id, name: p.data.location });
  revalidatePath("/admin");
  return { ok: `${p.data.name} ist angelegt. Die Einladung ging an ${p.data.email}.` };
}

export async function setPilot(fd: FormData) {
  await requirePlatformAdmin();
  const id = z.uuid().parse(fd.get("id"));
  await createAdminClient().from("organizations").update({ is_pilot: fd.get("pilot") === "1" }).eq("id", id);
  revalidatePath("/admin");
}
