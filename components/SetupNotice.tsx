import Link from "next/link";
import { canCollect } from "@/lib/context";
import type { Organization } from "@/lib/types";

/** Zeigt, was noch fehlt, bevor Karten Bewertungen annehmen. */
export function SetupNotice({ org, employees }: { org: Organization; employees: number }) {
  if (canCollect(org) && employees > 0) return null;
  const steps: [boolean, React.ReactNode][] = [
    [employees > 0, <>Mitarbeiter und Karten anlegen: <Link href="/dashboard/team">Team und Karten</Link></>],
    [!!org.consent_confirmed_at, <>Betriebsvereinbarung bzw. Zustimmung der Mitarbeiter bestätigen: <Link href="/dashboard/einstellungen#recht">Einstellungen</Link></>],
    [org.is_pilot || ["active", "trialing", "past_due"].includes(org.subscription_status), <>Abo abschließen: <Link href="/dashboard/einstellungen#abo">Einstellungen</Link></>],
  ];
  return (
    <div className="warn">
      <h3>Noch nicht aktiv</h3>
      <p style={{ margin: "4px 0" }}>Die Karten nehmen erst Bewertungen an, wenn diese Schritte erledigt sind:</p>
      <ul>{steps.map(([done, text], i) => <li key={i}><span className={`st ${done ? "ok" : "todo"}`}>{done ? "Erledigt" : "Offen"}</span> {text}</li>)}</ul>
    </div>
  );
}
