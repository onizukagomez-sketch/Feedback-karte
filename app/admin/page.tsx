import Link from "next/link";
import { requirePlatformAdmin } from "@/lib/admin";
import { createAdminClient } from "@/lib/supabase/admin";
import { monthlyPrice } from "@/lib/pricing";
import { BrandMark } from "@/components/icons";
import { ActionForm } from "@/components/ActionForm";
import { createPilot, setPilot } from "./actions";

export const metadata = { title: "Verwaltung", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

type OrgRow = { id: string; name: string; industry_key: string; is_pilot: boolean; subscription_status: string; consent_confirmed_at: string | null; created_at: string };

export default async function Admin() {
  await requirePlatformAdmin();
  const admin = createAdminClient();
  const [{ data: orgs }, { data: inds }, { data: emps }] = await Promise.all([
    admin.from("organizations").select("id, name, industry_key, is_pilot, subscription_status, consent_confirmed_at, created_at").order("created_at", { ascending: false }),
    admin.from("industry_templates").select("key, name").order("sort"),
    admin.from("employees").select("org_id").eq("active", true),
  ]);
  const seats = new Map<string, number>();
  for (const e of emps ?? []) seats.set(e.org_id, (seats.get(e.org_id) ?? 0) + 1);
  const indName = new Map((inds ?? []).map((i) => [i.key, i.name]));

  return (
    <>
      <header className="top"><div className="wrap"><Link className="brand" href="/admin"><BrandMark />Verwaltung</Link></div></header>
      <main className="band"><div className="wrap">
        <h1>Kunden</h1>
        <p className="lead">Nur für Sie sichtbar. Pilotkunden nutzen alles kostenlos, ohne Abo.</p>

        <section className="pan" style={{ marginTop: 20, maxWidth: 640 }}>
          <h2>Pilotkunden anlegen</h2>
          <ActionForm action={createPilot} submit="Anlegen und einladen">
            <div className="row2">
              <div className="field"><label htmlFor="name">Firmenname</label><input id="name" name="name" required /></div>
              <div className="field"><label htmlFor="industry">Branche</label>
                <select id="industry" name="industry">{(inds ?? []).map((i) => <option key={i.key} value={i.key}>{i.name}</option>)}</select></div>
            </div>
            <div className="row2">
              <div className="field"><label htmlFor="location">Erster Standort</label><input id="location" name="location" required /></div>
              <div className="field"><label htmlFor="email">E-Mail der Geschäftsführung</label><input id="email" name="email" type="email" required /></div>
            </div>
            <p className="small">Die Person bekommt eine E-Mail, legt ihr Passwort fest und landet im Dashboard. Dort trägt sie Mitarbeiter ein und bestätigt die Betriebsvereinbarung.</p>
          </ActionForm>
        </section>

        <div className="scroll" style={{ marginTop: 28 }}>
          <table className="tbl">
            <thead><tr><th>Firma</th><th>Branche</th><th className="n">Aktive MA</th><th className="n">Paket</th><th>Abo</th><th>Rechtsgrundlage</th><th>Pilot</th></tr></thead>
            <tbody>
              {((orgs ?? []) as OrgRow[]).map((o) => {
                const n = seats.get(o.id) ?? 0;
                return (
                  <tr key={o.id}>
                    <td>{o.name}<div className="small">seit {new Date(o.created_at).toLocaleDateString("de-AT")}</div></td>
                    <td>{indName.get(o.industry_key)}</td>
                    <td className="n">{n}</td>
                    <td className="n">{n ? `${monthlyPrice(n)} €` : "–"}</td>
                    <td>{o.subscription_status}</td>
                    <td><span className={`st ${o.consent_confirmed_at ? "ok" : "todo"}`}>{o.consent_confirmed_at ? "Bestätigt" : "Offen"}</span></td>
                    <td>
                      <form action={setPilot}>
                        <input type="hidden" name="id" value={o.id} /><input type="hidden" name="pilot" value={o.is_pilot ? "0" : "1"} />
                        <button className={`btn sm ${o.is_pilot ? "" : "sec"}`}>{o.is_pilot ? "Pilot ✓ (beenden)" : "Zum Pilot machen"}</button>
                      </form>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div></main>
    </>
  );
}
