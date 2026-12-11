"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { publicEnv } from "@/lib/env";

export type FormState = { error?: string; ok?: string } | undefined;

const Email = z.email("Bitte eine gültige E-Mail-Adresse eingeben.");
const Password = z.string().min(10, "Das Passwort braucht mindestens 10 Zeichen.").max(128);

export async function login(_: FormState, fd: FormData): Promise<FormState> {
  const email = Email.safeParse(fd.get("email"));
  if (!email.success) return { error: email.error.issues[0]!.message };
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email: email.data, password: String(fd.get("password") ?? "") });
  if (error) return { error: "E-Mail oder Passwort ist nicht korrekt, oder die E-Mail-Adresse ist noch nicht bestätigt." };
  redirect("/dashboard");
}

export async function signup(_: FormState, fd: FormData): Promise<FormState> {
  const email = Email.safeParse(fd.get("email"));
  if (!email.success) return { error: email.error.issues[0]!.message };
  const pw = Password.safeParse(fd.get("password"));
  if (!pw.success) return { error: pw.error.issues[0]!.message };
  if (fd.get("terms") !== "on") return { error: "Bitte stimmen Sie den AGB und dem Auftragsverarbeitungsvertrag zu." };
  const supabase = await createClient();
  const { error } = await supabase.auth.signUp({
    email: email.data,
    password: pw.data,
    options: { emailRedirectTo: `${publicEnv.siteUrl()}/auth/confirm?next=/onboarding` },
  });
  if (error) return { error: "Das Konto konnte nicht angelegt werden. Bitte später erneut versuchen." };
  return { ok: "Fast geschafft. Wir haben Ihnen eine E-Mail geschickt. Bitte klicken Sie auf den Link darin." };
}

export async function requestReset(_: FormState, fd: FormData): Promise<FormState> {
  const email = Email.safeParse(fd.get("email"));
  if (!email.success) return { error: email.error.issues[0]!.message };
  const supabase = await createClient();
  await supabase.auth.resetPasswordForEmail(email.data, {
    redirectTo: `${publicEnv.siteUrl()}/auth/confirm?next=/passwort-neu`,
  });
  // Immer dieselbe Antwort, damit niemand prüfen kann, welche Adressen registriert sind.
  return { ok: "Falls ein Konto existiert, ist eine E-Mail mit einem Link unterwegs." };
}

export async function updatePassword(_: FormState, fd: FormData): Promise<FormState> {
  const pw = Password.safeParse(fd.get("password"));
  if (!pw.success) return { error: pw.error.issues[0]!.message };
  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ password: pw.data });
  if (error) return { error: "Der Link ist abgelaufen. Bitte fordern Sie einen neuen an." };
  redirect("/dashboard");
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}
