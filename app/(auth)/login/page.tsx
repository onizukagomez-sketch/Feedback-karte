import Link from "next/link";
import { AuthForm } from "@/components/AuthForm";
import { login } from "../actions";

export const metadata = { title: "Anmelden" };

export default function Login() {
  return (
    <>
      <h1>Anmelden</h1>
      <p className="muted">Für Geschäftsführung und Führungskräfte.</p>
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
