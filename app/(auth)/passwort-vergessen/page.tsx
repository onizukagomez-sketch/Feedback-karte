import { AuthForm } from "@/components/AuthForm";
import { requestReset } from "../actions";

export const metadata = { title: "Passwort vergessen" };

export default function Forgot() {
  return (
    <>
      <h1>Passwort vergessen</h1>
      <p className="muted">Wir schicken Ihnen einen Link, mit dem Sie ein neues Passwort festlegen.</p>
      <AuthForm action={requestReset} submit="Link anfordern" fields={[{ name: "email", label: "E-Mail", type: "email", autoComplete: "email" }]} />
    </>
  );
}
