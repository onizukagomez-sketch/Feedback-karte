import Link from "next/link";
import { BrandMark } from "@/components/icons";
import { SiteFooter } from "@/components/SiteFooter";

export function LegalPage({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <>
      <header className="top"><div className="wrap"><Link className="brand" href="/"><BrandMark />Feedback-Karte</Link></div></header>
      <main className="band"><div className="wrap prose"><h1>{title}</h1>{children}</div></main>
      <SiteFooter />
    </>
  );
}
