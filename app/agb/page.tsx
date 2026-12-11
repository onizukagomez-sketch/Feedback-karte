import { LegalPage } from "@/components/LegalPage";

export const metadata = { title: "AGB" };

export default function Agb() {
  return (
    <LegalPage title="Allgemeine Geschäftsbedingungen">
      <p className="warn">Platzhalter. AGB und Auftragsverarbeitungsvertrag werden vor dem Start von einer Anwältin oder einem Anwalt erstellt.</p>
    </LegalPage>
  );
}
