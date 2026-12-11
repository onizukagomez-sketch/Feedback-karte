import { getManager, logoUrl } from "@/lib/context";
import { createAdminClient } from "@/lib/supabase/admin";
import { stripeConfigured } from "@/lib/stripe";
import { ActionForm } from "@/components/ActionForm";
import { EXTRA_SEAT, monthlyPrice, PACKAGES, SETUP_LARGE, SETUP_SMALL, setupPrice } from "@/lib/pricing";
import {
  confirmConsent, inviteManager, openPortal, removeLogo, removeManager, saveOrganization, startCheckout, uploadLogo,
} from "./actions";

export const metadata = { title: "Einstellungen" };

const COLORS: [string, string][] = [
  ["#c9a96e", "Champagner"], ["#8c2f39", "Bordeaux"], ["#2f5d62", "Petrol"], ["#5b6b8c", "Schieferblau"], ["#16181d", "Anthrazit"], ["#7a5c3e", "Cognac"],
];
const STATUS: Record<string, string> = {
  none: "Kein Abo", active: "Aktiv", trialing: "Testphase", past_due: "Zahlung offen", canceled: "Gekündigt",
  unpaid: "Unbezahlt", incomplete: "Zahlung nicht abgeschlossen", incomplete_expired: "Abgelaufen", paused: "Pausiert",
};

export default async function Settings({ searchParams }: { searchParams: Promise<{ abo?: string }> }) {
  const sp = await searchParams;
  const { supabase, org, isOwner, user } = await getManager();
  const [{ data: industries }, { data: members }, { count: seats }] = await Promise.all([
    supabase.from("industry_templates").select("key, name").order("sort"),
    supabase.from("memberships").select("user_id, role"),
    supabase.from("employees").select("id", { count: "exact", head: true }).eq("active", true),
  ]);
  const n = Math.max(1, seats ?? 1);
  const admin = isOwner ? createAdminClient() : null;
  const people = await Promise.all(
    (members ?? []).map(async (m) => ({
      ...m,
      email: admin ? (await admin.auth.admin.getUserById(m.user_id)).data.user?.email ?? "–" : m.user_id === user.id ? user.email : "Manager",
    })),
  );
  const logo = logoUrl(org.logo_path);
  const hasSub = !!org.stripe_subscription_id && org.subscription_status !== "canceled";

  return (
    <>
      <h1>Einstellungen</h1>
      {!isOwner && <p className="info">Nur der Inhaber des Zugangs kann Einstellungen ändern.</p>}

      <div className="grid2">
        <section className="pan">
          <h2>Firma und Aussehen</h2>
          <ActionForm action={saveOrganization} submit="Speichern">
            <div className="field"><label htmlFor="oname">Firmenname</label><input id="oname" name="name" defaultValue={org.name} required /></div>
            <div className="field">
              <label htmlFor="ind">Branche</label>
              <select id="ind" name="industry_key" defaultValue={org.industry_key}>{(industries ?? []).map((i) => <option key={i.key} value={i.key}>{i.name}</option>)}</select>
              <p className="hint">Ein Wechsel ändert die Kategorien. Bisherige Bewertungen bleiben, passen aber nicht mehr zu allen Spalten.</p>
            </div>
            <fieldset className="field" style={{ border: 0, padding: 0 }}>
              <legend style={{ fontSize: 14, fontWeight: 500 }}>Akzentfarbe</legend>
              <div className="sw">
                {COLORS.map(([c, n]) => (
                  <span key={c}>
                    <input type="radio" id={`c${c}`} name="brand_color" value={c} defaultChecked={org.brand_color === c} />
                    <label htmlFor={`c${c}`} style={{ background: c }} title={n}><span className="hp">{n}</span></label>
                  </span>
                ))}
              </div>
            </fieldset>
          </ActionForm>
        </section>

        <section className="pan">
          <h2>Logo</h2>
          {logo ? <p><img src={logo} alt="Aktuelles Logo" style={{ maxHeight: 60, maxWidth: 220, background: "#16181d", padding: 8 }} /></p> : <p className="muted">Noch kein Logo.</p>}
          <ActionForm action={uploadLogo} submit="Hochladen" encType="multipart/form-data">
            <div className="field"><label htmlFor="logo">PNG, JPG oder WebP, höchstens 512 KB. Am besten hell auf transparent.</label><input id="logo" name="logo" type="file" accept="image/png,image/jpeg,image/webp" /></div>
          </ActionForm>
          {logo && <form action={removeLogo}><button className="link">Logo entfernen</button></form>}
        </section>
      </div>

      <section className="pan" id="recht" style={{ marginTop: 28 }}>
        <h2>Rechtliche Grundlage</h2>
        {org.consent_confirmed_at ? (
          <p><span className="st ok">Bestätigt</span> {org.consent_basis === "betriebsvereinbarung" ? "Betriebsvereinbarung" : "Einzelzustimmung aller Mitarbeiter"} am {new Date(org.consent_confirmed_at).toLocaleDateString("de-AT")}.</p>
        ) : (
          <>
            <p>
              In Österreich braucht ein Bewertungssystem für Mitarbeiter vor dem Start eine Betriebsvereinbarung (§ 96 ArbVG)
              oder, ohne Betriebsrat, die schriftliche Zustimmung jedes Mitarbeiters (§ 10 AVRAG). Erst danach nehmen die Karten Bewertungen an.
            </p>
            <ActionForm action={confirmConsent} submit="Bestätigen">
              <div className="field">
                <label htmlFor="basis">Grundlage</label>
                <select id="basis" name="basis"><option value="betriebsvereinbarung">Betriebsvereinbarung mit dem Betriebsrat</option><option value="einzelzustimmung">Schriftliche Zustimmung aller Mitarbeiter (kein Betriebsrat)</option></select>
              </div>
              <p className="small"><label><input type="checkbox" name="confirm" /> Ich bestätige, dass diese Grundlage vorliegt und die Mitarbeiter informiert sind.</label></p>
            </ActionForm>
          </>
        )}
      </section>

      <section className="pan" id="abo">
        <h2>Abo und Rechnungen</h2>
        {sp.abo === "ok" && <p className="msg ok">Danke! Die Zahlung wird bestätigt, das kann einige Sekunden dauern.</p>}
        <p>Status: <span className={`st ${["active", "trialing"].includes(org.subscription_status) || org.is_pilot ? "ok" : "todo"}`}>{org.is_pilot ? "Pilotkunde" : STATUS[org.subscription_status] ?? org.subscription_status}</span>
          {org.current_period_end && hasSub && <span className="small"> · nächste Abrechnung {new Date(org.current_period_end).toLocaleDateString("de-AT")}</span>}</p>
        <p>Ihr Paket bei {n} aktiven Mitarbeitern: <b>{monthlyPrice(n)} € pro Monat</b>{!hasSub && <>, einmalige Einrichtung {setupPrice(n)} €</>} (zzgl. USt.).</p>
        <p className="small">
          Pakete: {PACKAGES.map((p) => `bis ${p.upTo} Mitarbeiter ${p.price} €`).join(" · ")} · jeder weitere {EXTRA_SEAT} €.
          Einrichtung {SETUP_SMALL} € bis 10 Mitarbeiter, {SETUP_LARGE} € darüber. Ändert sich die Teamgröße, wird anteilig verrechnet.
          Zahlung per SEPA-Lastschrift oder Karte über Stripe. Wir speichern keine Bank- oder Kartendaten.
        </p>
        {!stripeConfigured() ? <p className="small">Die Zahlung ist noch nicht eingerichtet.</p> : isOwner && (
          hasSub
            ? <form action={openPortal}><button className="btn sm">Rechnungen, Zahlungsart und Kündigung</button></form>
            : <form action={startCheckout}><button className="btn sm">Abo abschließen</button></form>
        )}
      </section>

      <section className="pan">
        <h2>Zugänge</h2>
        <table className="tbl">
          <tbody>
            {people.map((p) => (
              <tr key={p.user_id}>
                <td>{p.email}</td><td>{p.role === "owner" ? "Inhaber" : "Manager"}</td>
                <td className="n">{isOwner && p.role !== "owner" && <form action={removeManager}><input type="hidden" name="user_id" value={p.user_id} /><button className="link">Entfernen</button></form>}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {isOwner && (
          <ActionForm action={inviteManager} submit="Einladen" className="inline">
            <div className="field"><label htmlFor="inv">Weitere Führungskraft einladen (E-Mail)</label><input id="inv" name="email" type="email" className="inp" /></div>
          </ActionForm>
        )}
        <p className="small">Nur Führungskräfte haben Zugang. Mitarbeiter sehen keine Auswertungen.</p>
      </section>
    </>
  );
}
