import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { auditLog } from "@/db/schema";
import { requireAdmin } from "@/auth";
import { redirect } from "@/i18n/routing";

// Server-action guard: throws for non-admins, returns the admin's user id.
export async function adminId() {
  const s = await requireAdmin().catch(() => null);
  if (!s) throw new Error("Admins only");
  return s.user.id;
}

// Page guard: redirects non-admins to sign-in.
export async function adminPage(locale: string) {
  const s = await requireAdmin().catch(() => null);
  if (!s) redirect({ href: "/login", locale }); // login page links to /staff when enabled
}

export async function audit(actorId: string, action: string, entity: string, entityId?: string | number, data?: unknown) {
  await db().insert(auditLog).values({ actorId, action, entity, entityId: entityId === undefined ? null : String(entityId), data: data ?? null });
  revalidatePath("/", "layout");
}

export const str = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim();
export const opt = (fd: FormData, k: string) => str(fd, k) || null;
