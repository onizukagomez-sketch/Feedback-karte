import Link from "next/link";
import { getManager } from "@/lib/context";
import { f1, heat, MIN_REVIEWS, periodRange } from "@/lib/format";
import { benchmark, earlyWarnings, statsByEmployee, statsTotal, weakest } from "@/lib/stats";
import { Filters } from "@/components/Filters";
import { SetupNotice } from "@/components/SetupNotice";
import type { Employee, Location } from "@/lib/types";

export const metadata = { title: "Übersicht" };

export default async function Overview({ searchParams }: { searchParams: Promise<{ zeitraum?: string; anlass?: string }> }) {
  const sp = await searchParams;
  const { supabase, org, tpl } = await getManager();
  const period = periodRange(sp.zeitraum);
  const occasion = sp.anlass && tpl.occasions.includes(sp.anlass) ? sp.anlass : null;
  const cats = tpl.categories;

  const [{ data: emps }, { data: locs }, team, byEmp, bench, warnings] = await Promise.all([
    supabase.from("employees").select("id, display_name, location_id, active").order("display_name"),
    supabase.from("locations").select("id, name"),
    statsTotal(supabase, org.id, period.from, period.to, occasion),
    statsByEmployee(supabase, org.id, period.from, period.to, occasion),
    benchmark(supabase, tpl),
    earlyWarnings(supabase, org.id, tpl.categories),
  ]);
  const employees = ((emps ?? []) as Employee[]).filter((e) => e.active || byEmp.has(e.id));
  const locName = new Map(((locs ?? []) as Location[]).map((l) => [l.id, l.name]));
  const empName = new Map(employees.map((e) => [e.id, e.display_name]));

  const teamWeak = weakest(team, cats);
  const gaps = cats
    .filter((c) => team.categories[c] != null && bench.categories[c] != null)
    .map((c) => ({ c, d: team.categories[c]! - bench.categories[c]! }))
    .sort((a, b) => a.d - b.d);
  const focus = gaps[0] && gaps[0].d < 0 ? gaps[0].c : teamWeak?.cat;
  const benchLabel = bench.real ? `Branche Ø (${bench.firms} Firmen)` : "Richtwert Branche";

  return (
    <>
      <SetupNotice org={org} employees={employees.length} />
      <div className="dh">
        <div>
          <h1>Übersicht</h1>
          <p className="small">{period.label}{occasion ? ` · ${occasion}` : ""}. Werte erst ab {MIN_REVIEWS} Bewertungen.</p>
        </div>
        <Filters period={period.key} occasion={occasion ?? undefined} occasions={tpl.occasions} />
      </div>

      <div className="kpis">
        <div className="kpi"><div className="n">{f1(team.overall)} ★</div><div className="l">Gesamteindruck Team</div></div>
        <div className="kpi"><div className="n">{team.n}</div><div className="l">Bewertungen</div></div>
        <div className="kpi">
          <div className="n">{f1(bench.overall)} ★</div><div className="l">{benchLabel}</div>
          {team.overall != null && (
            <span className={`d ${team.overall >= bench.overall ? "up" : "dn"}`}>
              Ihr Team {team.overall >= bench.overall ? "+" : "−"} {f1(Math.abs(team.overall - bench.overall))}
            </span>
          )}
        </div>
        <div className="kpi">
          <div className="n">{gaps[0] && gaps[0].d < 0 ? `−${f1(-gaps[0].d)}` : "–"}</div>
          <div className="l">Größter Rückstand</div>
          <span className="d">{gaps[0] && gaps[0].d < 0 ? gaps[0].c : "kein Rückstand"}</span>
        </div>
      </div>

      <h2>Stärken und Schwächen je Mitarbeiter</h2>
      <p className="small">Rot umrandet: die schwächste Kategorie je Mitarbeiter. Auf den Namen klicken für Details.</p>
      <div className="scroll">
        <table className="hm">
          <thead>
            <tr><th>Mitarbeiter</th>{cats.map((c) => <th key={c} scope="col">{c}</th>)}<th>Gesamt</th><th>Anzahl</th></tr>
          </thead>
          <tbody>
            {employees.map((e) => {
              const st = byEmp.get(e.id);
              const w = weakest(st, cats);
              return (
                <tr key={e.id}>
                  <td className="nm">
                    <Link href={`/dashboard/mitarbeiter/${e.id}?zeitraum=${period.key}`}>{e.display_name}</Link>
                    {e.location_id && <div className="small">{locName.get(e.location_id)}</div>}
                  </td>
                  {st?.overall == null ? (
                    <td className="hid" colSpan={cats.length + 1}>Noch zu wenige Bewertungen (mind. {MIN_REVIEWS}). Ergebnisse sind zum Schutz ausgeblendet.</td>
                  ) : (
                    <>
                      {cats.map((c) => (
                        <td key={c} className={w?.cat === c ? "weak" : ""} style={{ background: heat(st.categories[c]) }}>{f1(st.categories[c])}</td>
                      ))}
                      <td style={{ background: heat(st.overall), fontWeight: 700 }}>{f1(st.overall)}</td>
                    </>
                  )}
                  <td className="cnt">{st?.n ?? 0}</td>
                </tr>
              );
            })}
            {employees.length === 0 && <tr><td className="hid" colSpan={cats.length + 3}>Noch keine Mitarbeiter angelegt.</td></tr>}
          </tbody>
          <tfoot>
            <tr>
              <td className="nm muted">{benchLabel}</td>
              {cats.map((c) => <td key={c}>{f1(bench.categories[c])}</td>)}
              <td>{f1(bench.overall)}</td><td />
            </tr>
          </tfoot>
        </table>
      </div>
      <div className="leg">schwach <i /> stark</div>

      <div className="grid2">
        <section className="pan">
          <h2>Frühwarnung</h2>
          {warnings.length === 0 ? (
            <p className="muted">Keine auffälligen Verschlechterungen in den letzten 3 Monaten.</p>
          ) : (
            warnings.slice(0, 5).map((w, i) => (
              <div className="tip" key={i}>
                <b>{empName.get(w.employee_id ?? "") ?? "Mitarbeiter"}: {w.cat}</b>
                von {f1(w.before)} auf {f1(w.now)} gesunken (letzte 3 Monate gegenüber den 3 Monaten davor).
              </div>
            ))
          )}
          <p className="small">Hinweis, kein Urteil: ein guter Anlass für ein unterstützendes Gespräch.</p>
        </section>
        <section className="pan">
          <h2>Schwerpunkt für das Team</h2>
          {focus ? (
            <>
              <div className="tip"><b>{focus}</b>{tpl.tips[focus]}</div>
              {tpl.impulses[focus] && (
                <>
                  <h3 style={{ marginTop: 14 }}>Impuls für das nächste Team-Meeting</h3>
                  <p><i>{tpl.impulses[focus][0]}</i></p>
                  <p>{tpl.impulses[focus][1]}</p>
                </>
              )}
            </>
          ) : (
            <p className="lock">Sobald genug Bewertungen da sind, erscheint hier der wichtigste Trainingsschwerpunkt.</p>
          )}
        </section>
      </div>
    </>
  );
}
