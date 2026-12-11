import Link from "next/link";
import { BrandMark } from "@/components/icons";
import { SiteFooter } from "@/components/SiteFooter";
import { PRODUCT_NAME } from "@/lib/brand";

export function LegalPage({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <>
      <header className="top"><div className="wrap"><Link className="brand" href="/"><BrandMark />{PRODUCT_NAME}</Link></div></header>
      <main className="band"><div className="wrap prose"><h1>{title}</h1>{children}</div></main>
      <SiteFooter />
    </>
  );
}
