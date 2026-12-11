import Link from "next/link";
import { BrandMark } from "@/components/icons";
import { SiteFooter } from "@/components/SiteFooter";
import { PRODUCT_NAME } from "@/lib/brand";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <header className="top"><div className="wrap"><Link className="brand" href="/"><BrandMark />{PRODUCT_NAME}</Link></div></header>
      <main className="band"><div className="narrow">{children}</div></main>
      <SiteFooter />
    </>
  );
}
