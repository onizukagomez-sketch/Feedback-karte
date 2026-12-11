import { getManager, logoUrl } from "@/lib/context";
import { f1, monthLabel, monthStart } from "@/lib/format";
import { comments, statsByEmployee, statsTotal, strongest, weakest } from "@/lib/stats";
import { PrintButton } from "@/components/PrintButton";
import type { Employee } from "@/lib/types";

export const metadata = { title: "Monatsbericht" };

export default async function Report({ searchParams }: { searchParams: Promise<{ monat?: string }> }) {
  const sp = await searchParams;
  const { supabase, org, tpl } = await getManager();
  const options = Array.from({ length: 12 }, (_, i) => monthStart(i + 1)); // abgeschlossene Monate
  const month = options.includes(sp.monat ?? "") ? sp.monat! : options[0]!;
  const prev = monthStart(1, new Date(`${month}T12:00:00Z`));

  const [{ data: empsRaw }, cur, before, byEmp, good] = await Promise.all([
    supabase.from("employees").select("id, display_name, location_id, active").order("display_name"),
    statsTotal(supabase, org.id, month, month),
    statsTotal(supabase, org.id, prev, prev),
    statsByEmployee(supabase, org.id, month, month),
    comments(supabase, org.id, month, month, { min: 5 }),
  ]);
  const emps = ((empsRaw ?? []) as Employee[]).filter((e) => byEmp.has(e.id));
  const w = weakest(cur, tpl.categories);
  const s = strongest(cur, tpl.categories);
  const logo = logoUrl(org.logo_path);
  const delta = cur.overall != null && before.overall != null ? cur.overall - before.overall : null;

  return (
    <>
      <div className="dh noprint">
        <form method="get" className="inline">
          <div className="field"><label htmlFor="monat">Monat</label>
            <select id="monat" name="monat" defaultValue={month} className="inp">{options.map((m) => <option key={m} value={m}>{monthLabel(m)}</option>)}</select></div>
          <button className="btn sec sm">Anzeigen</button>
        </form>
        <PrintButton />
      </div>
      <article className="sheet">
        <div className="sh">
          <div><h1 style={{ fontSize: 34 }}>Monatsbericht {monthLabel(month)}</h1><span className="small">{org.name}</span></div>
          {logo && <img src={logo} alt="" />}
        </div>

        <div className="kpis">
          <div className="kpi"><div className="n">{f1(cur.overall)} ★</div><div className="l">Gesamteindruck</div>
            {delta != null && <span className={`d ${delta >= 0 ? "up" : "dn"}`}>{delta >= 0 ? "+" : "−"} {f1(Math.abs(delta))} zum Vormonat</span>}</div>
          <div className="kpi"><div className="n">{cur.n}</div><div className="l">Bewertungen</div></div>
          <div className="kpi"><div className="n" style={{ fontSize: 28 }}>{s?.cat ?? "–"}</div><div className="l">Stärkste Kategorie</div></div>
          <div className="kpi"><div className="n" style={{ fontSize: 28 }}>{w?.cat ?? "–"}</div><div className="l">Entwicklungsfeld</div></div>
        </div>

        {cur.overall == null ? <p className="muted">In diesem Monat gab es weniger als 5 Bewertungen. Der Bericht bleibt zum Schutz leer.</p> : (
          <>
            <h2>Team</h2>
            <table className="tbl">
              <thead><tr><th>Mitarbeiter</th><th className="n">Anzahl</th><th className="n">Gesamt</th><th>Stärke</th><th>Entwicklungsfeld</th></tr></thead>
              <tbody>
                {emps.map((e) => {
                  const st = byEmp.get(e.id)!;
                  return (
                    <tr key={e.id}>
                      <td>{e.display_name}</td><td className="n">{st.n}</td><td className="n">{f1(st.overall)}</td>
                      <td>{st.overall == null ? "–" : strongest(st, tpl.categories)?.cat}</td>
                      <td>{st.overall == null ? "unter 5 Bewertungen" : weakest(st, tpl.categories)?.cat}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>

            {w && (
              <>
                <h2>Schwerpunkt im nächsten Monat: {w.cat}</h2>
                <p>{tpl.tips[w.cat]}</p>
                {tpl.impulses[w.cat] && <p><i>Für das Team-Meeting:</i> {tpl.impulses[w.cat][0]} {tpl.impulses[w.cat][1]}</p>}
              </>
            )}

            {good.length > 0 && (
              <>
                <h2>Stimmen der Kunden</h2>
                <div className="quotes">{good.slice(0, 6).map((c, i) => <figure key={i}><blockquote>„{c.comment}“</blockquote></figure>)}</div>
              </>
            )}
          </>
        )}
      </article>
    </>
  );
}
