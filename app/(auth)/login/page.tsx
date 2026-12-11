import Link from "next/link";
import { AuthForm } from "@/components/AuthForm";
import { login } from "../actions";

export const metadata = { title: "Anmelden" };

export default async function Login({ searchParams }: { searchParams: Promise<{ fehler?: string }> }) {
  const { fehler } = await searchParams;
  return (
    <>
      <h1>Anmelden</h1>
      <p className="muted">Für Geschäftsführung und Führungskräfte.</p>
      {fehler === "link" && <p className="msg err" role="alert">Der Link ist abgelaufen oder wurde schon benutzt. Bitte melden Sie sich an oder fordern Sie einen neuen Link an.</p>}
      <AuthForm
        action={login}
        submit="Anmelden"
        fields={[
          { name: "email", label: "E-Mail", type: "email", autoComplete: "email" },
          { name: "password", label: "Passwort", type: "password", autoComplete: "current-password" },
        ]}
      />
      <p className="small"><Link href="/passwort-vergessen">Passwort vergessen?</Link> · <Link href="/registrieren">Neuen Zugang anlegen</Link></p>
    </>
  );
}
