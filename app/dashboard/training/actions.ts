"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getManager } from "@/lib/context";

const Plan = z.object({
  employee_id: z.uuid(),
  category: z.string().min(1).max(80),
  note: z.string().max(2000).optional().default(""),
});

export async function createPlan(fd: FormData) {
  const { supabase, org, tpl } = await getManager();
  const p = Plan.safeParse(Object.fromEntries(fd));
  if (!p.success || !tpl.categories.includes(p.data.category)) return;
  await supabase.from("training_plans").insert({
    org_id: org.id,
    employee_id: p.data.employee_id,
    category: p.data.category,
    note: p.data.note || tpl.tips[p.data.category] || null,
  });
  revalidatePath("/dashboard/training");
  redirect("/dashboard/training");
}

export async function togglePlan(fd: FormData) {
  const { supabase } = await getManager();
  const id = z.uuid().parse(fd.get("id"));
  await supabase.from("training_plans").update({ done: fd.get("done") === "1" }).eq("id", id);
  revalidatePath("/dashboard/training");
}

export async function deletePlan(fd: FormData) {
  const { supabase } = await getManager();
  const id = z.uuid().parse(fd.get("id"));
  await supabase.from("training_plans").delete().eq("id", id);
  revalidatePath("/dashboard/training");
}
