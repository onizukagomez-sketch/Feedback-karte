import { LegalPage } from "@/components/LegalPage";

export const metadata = { title: "Impressum" };

// VORLAGE: Vor dem Start mit echten Firmendaten füllen (§ 5 ECG, § 25 MedienG, § 14 UGB).
export default function Impressum() {
  return (
    <LegalPage title="Impressum">
      <p className="warn">Platzhalter. Bitte vor dem Start mit den echten Firmendaten ersetzen.</p>
      <p>[Firmenname]<br />[Straße, PLZ Ort, Österreich]<br />E-Mail: [E-Mail]<br />Telefon: [Telefon]</p>
      <p>Firmenbuchnummer: [FN] · Firmenbuchgericht: [Gericht]<br />UID-Nummer: [ATU…]<br />Unternehmensgegenstand: Software für Kundenfeedback<br />Mitglied der WKO, Gewerbe: [Gewerbe] · Behörde: [Bezirkshauptmannschaft / Magistrat]</p>
    </LegalPage>
  );
}
