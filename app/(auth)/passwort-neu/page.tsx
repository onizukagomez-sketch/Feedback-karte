import { AuthForm } from "@/components/AuthForm";
import { updatePassword } from "../actions";

export const metadata = { title: "Neues Passwort" };

export default function NewPassword() {
  return (
    <>
      <h1>Neues Passwort</h1>
      <AuthForm action={updatePassword} submit="Speichern" fields={[{ name: "password", label: "Neues Passwort (mindestens 10 Zeichen)", type: "password", autoComplete: "new-password" }]} />
    </>
  );
}
