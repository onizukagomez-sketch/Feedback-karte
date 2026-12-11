import { LegalPage } from "@/components/LegalPage";
import { PRODUCT_NAME } from "@/lib/brand";

export const metadata = { title: "Datenschutz" };

// Entwurf, kein Rechtsrat. Vor dem Start anwaltlich prüfen lassen.
export default function Datenschutz() {
  return (
    <LegalPage title="Datenschutz">
      <p className="warn">Entwurf. Vor dem Start anwaltlich prüfen lassen und Firmendaten ergänzen.</p>

      <h2 id="bewertung">Für Kundinnen und Kunden, die bewerten</h2>
      <p>
        Ihre Bewertung ist anonym. Wir speichern nur Ihre Sterne, Ihren freiwilligen Kommentar, den Anlass und den Monat.
        Wir speichern keine IP-Adresse, keine Uhrzeit, keine Gerätedaten und setzen keine Cookies. Ihre Bewertung wird erst
        einige Stunden später und nur zusammen mit mindestens vier weiteren Bewertungen für die Führungskraft sichtbar.
      </p>
      <p>
        Bitte schreiben Sie keine Namen oder Kontaktdaten in den Kommentar. Verantwortlich für die Auswertung ist das
        Unternehmen, dessen Mitarbeiter Sie bewerten. {PRODUCT_NAME} verarbeitet die Daten in dessen Auftrag
        (Art. 28 DSGVO). Die Daten liegen in einem Rechenzentrum in Frankfurt am Main.
      </p>

      <h2>Für Unternehmen und Führungskräfte</h2>
      <p>
        Für Ihr Benutzerkonto speichern wir E-Mail-Adresse und Passwort (verschlüsselt). Zahlungen wickelt Stripe Payments
        Europe Ltd. (Irland) ab. Zahlungsdaten wie Kontonummer oder Kartendaten speichern wir nicht. Unterauftragsverarbeiter:
        Supabase (Hosting der Datenbank, Region Frankfurt), Stripe (Zahlungen), [Hosting der Website].
      </p>
      <p>Verantwortlicher: [Firmenname, Adresse, E-Mail]. Sie haben das Recht auf Auskunft, Berichtigung, Löschung, Einschränkung, Datenübertragbarkeit und Widerspruch sowie auf Beschwerde bei der Datenschutzbehörde (dsb.gv.at).</p>
    </LegalPage>
  );
}
