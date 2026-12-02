import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { auditLog } from "@/db/schema";
import { requireAdmin } from "@/auth";
import { redirect } from "@/i18n/routing";
import { staffConfig } from "@/lib/staff-auth";

// Server-action guard: throws for non-admins, returns the admin's user id.
export async function adminId() {
  const s = await requireAdmin().catch(() => null);
  if (!s) throw new Error("Admins only");
  return s.user.id;
}

// Page guard: non-admins go to staff sign-in (password) when enabled, else the normal login.
export async function adminPage(locale: string) {
  const s = await requireAdmin().catch(() => null);
  if (!s) redirect({ href: staffConfig().enabled ? "/staff" : "/login", locale });
}

export async function audit(actorId: string, action: string, entity: string, entityId?: string | number, data?: unknown) {
  await db().insert(auditLog).values({ actorId, action, entity, entityId: entityId === undefined ? null : String(entityId), data: data ?? null });
  revalidatePath("/", "layout");
}

export const str = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim();
export const opt = (fd: FormData, k: string) => str(fd, k) || null;
