import { redirect } from "@/i18n/routing";

export default async function Verify({ params }: { params: Promise<{ locale: string; code: string }> }) {
  const { locale, code } = await params;
  redirect({ href: `/certificate/${code}`, locale });
}
