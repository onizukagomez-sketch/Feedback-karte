"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

export type State = { error?: string } | undefined;

const Input = z.object({
  name: z.string().trim().min(2, "Bitte den Firmennamen eingeben.").max(120),
  industry: z.string().regex(/^[a-z_]+$/),
  location: z.string().trim().min(1, "Bitte mindestens einen Standort eingeben.").max(80),
});

export async function createOrganization(_: State, fd: FormData): Promise<State> {
  const p = Input.safeParse(Object.fromEntries(fd));
  if (!p.success) return { error: p.error.issues[0]!.message };
  const supabase = await createClient();
  const { data: orgId, error } = await supabase.rpc("create_organization", { p_name: p.data.name, p_industry: p.data.industry });
  if (error || !orgId) return { error: "Die Firma konnte nicht angelegt werden." };
  await supabase.from("locations").insert({ org_id: orgId, name: p.data.location });
  redirect("/dashboard/team");
}
