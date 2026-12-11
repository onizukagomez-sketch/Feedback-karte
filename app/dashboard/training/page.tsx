import Link from "next/link";
import { getManager } from "@/lib/context";
import { f1, monthStart } from "@/lib/format";
import { statsByEmployee, weakest } from "@/lib/stats";
import { createPlan, deletePlan, togglePlan } from "./actions";
import type { Employee } from "@/lib/types";

export const metadata = { title: "Training" };

type Plan = { id: string; employee_id: string; category: string; started_on: string; note: string | null; done: boolean };

const firstOfMonth = (iso: string) => `${iso.slice(0, 7)}-01`;
const shift = (iso: string, months: number) => {
  const d = new Date(`${iso.slice(0, 7)}-01T00:00:00Z`);
  d.setUTCMonth(d.getUTCMonth() + months);
  return d.toISOString().slice(0, 10);
};

export default async function Training() {
  const { supabase, org, tpl } = await getManager();
  const [{ data: plansRaw }, { data: empsRaw }, recent] = await Promise.all([
    supabase.from("training_plans").select("id, employee_id, category, started_on, note, done").order("done").order("started_on", { ascending: false }),
    supabase.from("employees").select("id, display_name, location_id, active").eq("active", true).order("display_name"),
    statsByEmployee(supabase, org.id, monthStart(5), monthStart(0)),
  ]);
  const plans = (plansRaw ?? []) as Plan[];
  const emps = (empsRaw ?? []) as Employee[];
  const name = new Map(emps.map((e) => [e.id, e.display_name]));

  // Vorher (6 Monate vor Start) und Nachher (ab Startmonat) je Plan
  const compare = await Promise.all(
    plans.map(async (p) => {
      const start = firstOfMonth(p.started_on);
      const [before, after] = await Promise.all([
        statsByEmployee(supabase, org.id, shift(start, -6), shift(start, -1)),
        statsByEmployee(supabase, org.id, start, monthStart(0)),
      ]);
      return { before: before.get(p.employee_id), after: after.get(p.employee_id) };
    }),
  );

  const open = new Set(plans.filter((p) => !p.done).map((p) => p.employee_id));
  const suggestions = emps
    .filter((e) => !open.has(e.id))
    .map((e) => ({ e, w: weakest(recent.get(e.id), tpl.categories) }))
    .filter((x) => x.w);

  return (
    <>
      <h1>Training</h1>
      <p className="lead">Ein Schwerpunkt pro Mitarbeiter. Nach dem Start sehen Sie, ob sich die Kategorie verbessert.</p>

      {suggestions.length > 0 && (
        <section className="pan" style={{ marginTop: 20 }}>
          <h2>Vorschläge</h2>
          <p className="small">Schwächste Kategorie der letzten 6 Monate, für Mitarbeiter ohne offenen Plan.</p>
          {suggestions.map(({ e, w }) => (
            <form action={createPlan} key={e.id} className="inline" style={{ margin: "10px 0" }}>
              <input type="hidden" name="employee_id" value={e.id} />
              <input type="hidden" name="category" value={w!.cat} />
              <span style={{ flex: "1 1 260px" }}><b>{e.display_name}</b>: {w!.cat} ({f1(w!.v)})</span>
              <button className="btn sm" type="submit">Plan anlegen</button>
            </form>
          ))}
        </section>
      )}

      <h2 style={{ marginTop: 30 }}>Pläne</h2>
      {plans.length === 0 && <p className="muted">Noch keine Trainingspläne.</p>}
      {plans.map((p, i) => {
        const b = compare[i]!.before?.categories[p.category];
        const a = compare[i]!.after?.categories[p.category];
        return (
          <div className="plan" key={p.id}>
            <div className="hd">
              <h3>{name.get(p.employee_id) ?? "Ehemaliger Mitarbeiter"}: {p.category}</h3>
              <span className={`st ${p.done ? "ok" : ""}`}>{p.done ? "Abgeschlossen" : `Seit ${new Date(p.started_on).toLocaleDateString("de-AT")}`}</span>
            </div>
            {p.note && <p>{p.note}</p>}
            <p className="small">
              Vorher {f1(b)} · Nachher {f1(a)}
              {b != null && a != null && <span className={a >= b ? "up" : "dn"}> ({a >= b ? "+" : "−"}{f1(Math.abs(a - b))})</span>}
              {a == null && " (Nachher-Wert erscheint ab 5 neuen Bewertungen)"}
            </p>
            <div className="inline">
              <form action={togglePlan}>
                <input type="hidden" name="id" value={p.id} /><input type="hidden" name="done" value={p.done ? "0" : "1"} />
                <button className="btn sec sm">{p.done ? "Wieder öffnen" : "Als erledigt markieren"}</button>
              </form>
              <form action={deletePlan}>
                <input type="hidden" name="id" value={p.id} />
                <button className="link">Löschen</button>
              </form>
            </div>
          </div>
        );
      })}

      <section className="pan" style={{ marginTop: 30 }}>
        <h2>Eigenen Plan anlegen</h2>
        <form action={createPlan}>
          <div className="row2">
            <div className="field"><label htmlFor="emp">Mitarbeiter</label>
              <select id="emp" name="employee_id" required>{emps.map((e) => <option key={e.id} value={e.id}>{e.display_name}</option>)}</select></div>
            <div className="field"><label htmlFor="cat">Kategorie</label>
              <select id="cat" name="category">{tpl.categories.map((c) => <option key={c}>{c}</option>)}</select></div>
          </div>
          <div className="field"><label htmlFor="note">Maßnahme (leer lassen für den Standard-Tipp)</label><textarea id="note" name="note" maxLength={2000} /></div>
          <button className="btn sm" disabled={emps.length === 0}>Plan anlegen</button>
          {emps.length === 0 && <p className="hint">Zuerst <Link href="/dashboard/team">Mitarbeiter anlegen</Link>.</p>}
        </form>
      </section>
    </>
  );
}
