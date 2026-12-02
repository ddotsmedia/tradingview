import type { ReactNode } from "react";
import { Header } from "@/components/ui/Header";
import { AnnounceBar, Badge, Footer } from "@/components/home/Chrome";

// Public-site chrome. Admin (/admin/*) sits outside this group and uses its own app shell.
export default function SiteLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <AnnounceBar />
      <Header />
      <main id="top">{children}</main>
      <Footer />
      <Badge />
    </>
  );
}
