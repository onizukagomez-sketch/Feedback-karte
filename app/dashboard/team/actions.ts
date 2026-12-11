"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getManager } from "@/lib/context";
import { syncSeats } from "@/lib/stripe";

const uuid = z.uuid();
const done = async (orgId: string, seats = false) => {
  if (seats) await syncSeats(orgId);
  revalidatePath("/dashboard/team");
};

export async function addLocation(fd: FormData) {
  const { supabase, org } = await getManager();
  const name = z.string().trim().min(1).max(80).safeParse(fd.get("name"));
  if (!name.success) return;
  await supabase.from("locations").insert({ org_id: org.id, name: name.data });
  await done(org.id);
}

export async function deleteLocation(fd: FormData) {
  const { supabase, org } = await getManager();
  await supabase.from("locations").delete().eq("id", uuid.parse(fd.get("id")));
  await done(org.id);
}

export async function addEmployee(fd: FormData) {
  const { supabase, org } = await getManager();
  const name = z.string().trim().min(2).max(80).safeParse(fd.get("name"));
  if (!name.success) return;
  const loc = fd.get("location_id");
  const { data: emp } = await supabase
    .from("employees")
    .insert({ org_id: org.id, display_name: name.data, location_id: loc ? uuid.parse(loc) : null })
    .select("id")
    .single();
  // Jeder neue Mitarbeiter bekommt gleich eine Karte
  if (emp) await supabase.from("cards").insert({ org_id: org.id, employee_id: emp.id });
  await done(org.id, true);
}

export async function updateEmployee(fd: FormData) {
  const { supabase, org } = await getManager();
  const id = uuid.parse(fd.get("id"));
  const loc = fd.get("location_id");
  await supabase.from("employees").update({ location_id: loc ? uuid.parse(loc) : null }).eq("id", id);
  await done(org.id);
}

export async function setEmployeeActive(fd: FormData) {
  const { supabase, org } = await getManager();
  await supabase.from("employees").update({ active: fd.get("active") === "1" }).eq("id", uuid.parse(fd.get("id")));
  await done(org.id, true);
}

/** Löscht den Mitarbeiter mit allen seinen Bewertungen (z. B. nach Austritt). */
export async function deleteEmployee(fd: FormData) {
  const { supabase, org } = await getManager();
  if (fd.get("confirm") !== "LÖSCHEN") return;
  await supabase.from("employees").delete().eq("id", uuid.parse(fd.get("id"))).eq("active", false);
  await done(org.id, true);
}

export async function addCard(fd: FormData) {
  const { supabase, org } = await getManager();
  await supabase.from("cards").insert({ org_id: org.id, employee_id: uuid.parse(fd.get("employee_id")) });
  await done(org.id);
}

export async function setCardActive(fd: FormData) {
  const { supabase, org } = await getManager();
  await supabase.from("cards").update({ active: fd.get("active") === "1" }).eq("id", uuid.parse(fd.get("id")));
  await done(org.id);
}
