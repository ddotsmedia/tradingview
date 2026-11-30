import { auth } from "@/auth";

// Current user or null; never throws (DB down → signed out).
export async function currentUser() {
  try {
    const s = await auth();
    return s?.user ?? null;
  } catch {
    return null;
  }
}

export async function requireUser() {
  const u = await currentUser();
  if (!u) throw new Error("Sign in required");
  return u;
}
