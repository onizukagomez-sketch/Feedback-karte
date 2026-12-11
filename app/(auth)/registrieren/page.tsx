import Link from "next/link";
import { AuthForm } from "@/components/AuthForm";
import { signup } from "../actions";

export const metadata = { title: "Zugang anlegen" };

export default function Register() {
  return (
    <>
      <h1>Zugang anlegen</h1>
      <p className="muted">Danach legen Sie Ihre Firma, Standorte und Mitarbeiter an.</p>
      <AuthForm
        action={signup}
        submit="Zugang anlegen"
        terms
        fields={[
          { name: "email", label: "Geschäftliche E-Mail", type: "email", autoComplete: "email" },
          { name: "password", label: "Passwort (mindestens 10 Zeichen)", type: "password", autoComplete: "new-password" },
        ]}
      />
      <p className="small">Schon registriert? <Link href="/login">Anmelden</Link></p>
    </>
  );
}
