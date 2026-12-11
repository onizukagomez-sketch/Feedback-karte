import Link from "next/link";
import { notFound } from "next/navigation";
import { getManager } from "@/lib/context";
import { f1, heat, MIN_REVIEWS, monthLabel, monthStart, periodRange } from "@/lib/format";
import { benchmark, comments, statsByEmployee, statsByMonth, strongest, weakest } from "@/lib/stats";
import { Filters } from "@/components/Filters";
import { createPlan } from "../../training/actions";
import type { Employee } from "@/lib/types";

export const metadata = { title: "Mitarbeiter" };

export default async function EmployeePage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ zeitraum?: string }> }) {
  const { id } = await params;
  const sp = await searchParams;
  const { supabase, org, tpl } = await getManager();
  const { data: emp } = await supabase.from("employees").select("id, display_name, location_id, active").eq("id", id).maybeSingle<Employee>();
  if (!emp) notFound();
  const period = periodRange(sp.zeitraum);
  const cats = tpl.categories;

  const [byEmp, months, bench, coms] = await Promise.all([
    statsByEmployee(supabase, org.id, period.from, period.to),
    statsByMonth(supabase, org.id, monthStart(11), monthStart(0), emp.id),
    benchmark(supabase, tpl),
    comments(supabase, org.id, period.from, period.to, { employee: emp.id }),
  ]);
  const st = byEmp.get(emp.id);
  const w = weakest(st, cats);
  const s = strongest(st, cats);

  return (
    <>
      <p className="small noprint"><Link href={`/dashboard?zeitraum=${period.key}`}>← Übersicht</Link></p>
      <div className="dh">
        <div><h1>{emp.display_name}</h1><p className="small">{period.label} · {st?.n ?? 0} Bewertungen</p></div>
        <Filters period={period.key} />
      </div>

      {st?.overall == null ? (
        <p className="info">Noch zu wenige Bewertungen (mindestens {MIN_REVIEWS}). Zum Schutz der Kunden und des Mitarbeiters werden Ergebnisse erst danach angezeigt.</p>
      ) : (
        <div className="grid2" style={{ marginTop: 0 }}>
          <section>
            <h2>Kategorien</h2>
            <div className="bars">
              <div className="r"><b>Gesamteindruck</b><div className="t"><i style={{ width: `${(st.overall / 5) * 100}%`, background: heat(st.overall) }} /></div><span className="v">{f1(st.overall)}</span></div>
              {cats.map((c) => (
                <div className="r" key={c}>
                  <span>{c}</span>
                  <div className="t"><i style={{ width: `${((st.categories[c] ?? 0) / 5) * 100}%`, background: heat(st.categories[c]) }} /></div>
                  <span className="v">{f1(st.categories[c])}</span>
                </div>
              ))}
            </div>
            <p className="small">{bench.real ? "Branchenschnitt" : "Richtwert"} zum Vergleich: {cats.map((c) => `${c} ${f1(bench.categories[c])}`).join(" · ")}</p>
          </section>
          <section className="pan">
            {s && <div className="tip"><b>Stärke: {s.cat}</b>Bitte im nächsten Gespräch anerkennen.</div>}
            {w && (
              <>
                <div className="tip"><b>Entwicklungsfeld: {w.cat}</b>{tpl.tips[w.cat]}</div>
                <form action={createPlan} className="noprint">
                  <input type="hidden" name="employee_id" value={emp.id} />
                  <input type="hidden" name="category" value={w.cat} />
                  <button className="btn sm" type="submit">Trainingsplan für „{w.cat}“ anlegen</button>
                </form>
              </>
            )}
          </section>
        </div>
      )}

      <h2 style={{ marginTop: 30 }}>Verlauf (12 Monate)</h2>
      <div className="scroll">
        <table className="tbl">
          <thead><tr><th>Monat</th><th className="n">Anzahl</th><th className="n">Gesamt</th>{cats.map((c) => <th key={c} className="n">{c}</th>)}</tr></thead>
          <tbody>
            {months.length === 0 && <tr><td colSpan={cats.length + 3} className="muted">Noch keine Bewertungen.</td></tr>}
            {months.map((m) => (
              <tr key={m.review_month}>
                <td>{monthLabel(m.review_month)}</td><td className="n">{m.n}</td><td className="n">{f1(m.overall)}</td>
                {cats.map((c) => <td key={c} className="n">{f1(m.categories[c])}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="small">Monate mit weniger als {MIN_REVIEWS} Bewertungen zeigen nur die Anzahl.</p>

      <h2 style={{ marginTop: 30 }}>Kommentare</h2>
      {coms.length === 0 ? <p className="muted">Keine Kommentare im Zeitraum.</p> : (
        <div className="quotes">
          {coms.map((c, i) => (
            <figure key={i}>
              <blockquote>„{c.comment}“</blockquote>
              <figcaption>{monthLabel(c.review_month)}{c.occasion ? ` · ${c.occasion}` : ""} · {c.overall} ★</figcaption>
            </figure>
          ))}
        </div>
      )}
    </>
  );
}
