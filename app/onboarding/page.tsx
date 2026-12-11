import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { BrandMark } from "@/components/icons";
import { OnboardingForm } from "./OnboardingForm";
import { PRODUCT_NAME } from "@/lib/brand";

export const metadata = { title: "Firma einrichten" };

export default async function Onboarding() {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) redirect("/login");
  const { count } = await supabase.from("memberships").select("org_id", { count: "exact", head: true }).eq("user_id", auth.user.id);
  if (count) redirect("/dashboard");
  const { data: industries } = await supabase.from("industry_templates").select("key, name").order("sort");
  return (
    <>
      <header className="top"><div className="wrap"><Link className="brand" href="/"><BrandMark />{PRODUCT_NAME}</Link></div></header>
      <main className="band"><div className="narrow">
        <h1>Firma einrichten</h1>
        <p className="muted">Drei Angaben, dann legen Sie Ihr Team an.</p>
        <OnboardingForm industries={industries ?? []} />
      </div></main>
    </>
  );
}
