import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { staffConfig } from "@/lib/staff-auth";
import { StaffForm } from "@/components/admin/StaffForm";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Staff sign-in", robots: { index: false, follow: false } };

// Staff-only (English). 404 unless ADMIN_EMAIL + ADMIN_PASSWORD (12+ chars) are set on the server.
export default async function Staff({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  if (!staffConfig().enabled) notFound();
  return (
    <section className="page">
      <div className="wrap prose">
        <h1 style={{ fontSize: "clamp(32px,4vw,52px)" }}>Staff sign-in</h1>
        <p>For Trade Route administrators.</p>
        <StaffForm locale={locale} />
      </div>
    </section>
  );
}
