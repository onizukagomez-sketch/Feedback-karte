import Link from "next/link";
import { getManager } from "@/lib/context";
import { publicEnv } from "@/lib/env";
import { SetupNotice } from "@/components/SetupNotice";
import { monthlyPrice } from "@/lib/pricing";
import type { Card, Employee, Location } from "@/lib/types";
import {
  addCard, addEmployee, addLocation, deleteEmployee, deleteLocation, setCardActive, setEmployeeActive, updateEmployee,
} from "./actions";

export const metadata = { title: "Team und Karten" };

export default async function Team() {
  const { supabase, org } = await getManager();
  const [{ data: l }, { data: e }, { data: c }] = await Promise.all([
    supabase.from("locations").select("id, name").order("name"),
    supabase.from("employees").select("id, display_name, location_id, active").order("active", { ascending: false }).order("display_name"),
    supabase.from("cards").select("id, employee_id, token, active, created_at").order("created_at"),
  ]);
  const locs = (l ?? []) as Location[];
  const emps = (e ?? []) as Employee[];
  const cards = (c ?? []) as Card[];
  const site = publicEnv.siteUrl();
  const active = emps.filter((x) => x.active).length;

  const LocationSelect = ({ value, id }: { value?: string | null; id: string }) => (
    <select id={id} name="location_id" defaultValue={value ?? ""} className="inp">
      <option value="">Kein Standort</option>
      {locs.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
    </select>
  );

  return (
    <>
      <SetupNotice org={org} employees={active} />
      <h1>Team und Karten</h1>
      <p className="lead">{active} aktive Mitarbeiter, Paket {monthlyPrice(active)} € pro Monat (zzgl. USt.). Änderungen werden anteilig verrechnet.</p>

      <div className="layout2" style={{ marginTop: 24 }}>
        <section>
          <h2>Mitarbeiter</h2>
          <form action={addEmployee} className="inline" style={{ margin: "12px 0 20px" }}>
            <div className="field"><label htmlFor="nname">Name, wie er auf der Karte steht</label><input id="nname" name="name" className="inp" required minLength={2} maxLength={80} /></div>
            <div className="field"><label htmlFor="nloc">Standort</label><LocationSelect id="nloc" value={locs[0]?.id} /></div>
            <button className="btn sm">Hinzufügen</button>
          </form>

          {emps.length === 0 && <p className="muted">Noch keine Mitarbeiter.</p>}
          {emps.map((emp) => (
            <div className="plan" key={emp.id} style={{ opacity: emp.active ? 1 : 0.6 }}>
              <div className="hd">
                <h3>{emp.display_name}</h3>
                <span className={`st ${emp.active ? "ok" : ""}`}>{emp.active ? "Aktiv" : "Inaktiv"}</span>
              </div>
              <div className="inline" style={{ margin: "8px 0" }}>
                <form action={updateEmployee} className="inline">
                  <input type="hidden" name="id" value={emp.id} />
                  <LocationSelect id={`loc-${emp.id}`} value={emp.location_id} />
                  <button className="btn sec sm">Standort speichern</button>
                </form>
                <form action={setEmployeeActive}>
                  <input type="hidden" name="id" value={emp.id} /><input type="hidden" name="active" value={emp.active ? "0" : "1"} />
                  <button className="btn sec sm">{emp.active ? "Deaktivieren" : "Aktivieren"}</button>
                </form>
              </div>
              {cards.filter((k) => k.employee_id === emp.id).map((k) => (
                <div key={k.id} className="inline" style={{ margin: "6px 0" }}>
                  <span className="url" style={{ flex: "1 1 260px", opacity: k.active ? 1 : 0.5 }}>{site}/b/{k.token}</span>
                  <Link className="btn sec sm" href={`/dashboard/team/karte/${k.id}`}>Karte und QR-Code</Link>
                  <form action={setCardActive}>
                    <input type="hidden" name="id" value={k.id} /><input type="hidden" name="active" value={k.active ? "0" : "1"} />
                    <button className="link">{k.active ? "Sperren (verloren)" : "Entsperren"}</button>
                  </form>
                </div>
              ))}
              {emp.active && (
                <form action={addCard}><input type="hidden" name="employee_id" value={emp.id} /><button className="link">Weitere Karte anlegen</button></form>
              )}
              {!emp.active && (
                <details style={{ marginTop: 8 }}>
                  <summary className="small" style={{ cursor: "pointer" }}>Endgültig löschen</summary>
                  <form action={deleteEmployee} className="inline" style={{ marginTop: 8 }}>
                    <input type="hidden" name="id" value={emp.id} />
                    <div className="field"><label htmlFor={`del-${emp.id}`}>Löscht auch alle Bewertungen dieses Mitarbeiters. Zum Bestätigen LÖSCHEN eintippen.</label>
                      <input id={`del-${emp.id}`} name="confirm" className="inp" autoComplete="off" /></div>
                    <button className="btn danger sm">Löschen</button>
                  </form>
                </details>
              )}
            </div>
          ))}
        </section>

        <aside className="pan">
          <h2>Standorte</h2>
          <table className="tbl">
            <tbody>
              {locs.map((x) => (
                <tr key={x.id}>
                  <td>{x.name}</td>
                  <td className="n"><form action={deleteLocation}><input type="hidden" name="id" value={x.id} /><button className="link">Entfernen</button></form></td>
                </tr>
              ))}
            </tbody>
          </table>
          <form action={addLocation} className="inline" style={{ marginTop: 12 }}>
            <div className="field"><label htmlFor="lname">Neuer Standort</label><input id="lname" name="name" className="inp" required maxLength={80} /></div>
            <button className="btn sm">Hinzufügen</button>
          </form>
          <div className="note">
            <b>So kommt der Link auf die Karte</b>
            Kostenlose App „NFC Tools“ öffnen, „Schreiben“, „Datensatz hinzufügen“, „URL“, den Link eintragen und die Karte ans Handy halten.
            Danach die Karte sperren (schreibschützen), damit niemand den Link ändern kann.
          </div>
        </aside>
      </div>
    </>
  );
}
