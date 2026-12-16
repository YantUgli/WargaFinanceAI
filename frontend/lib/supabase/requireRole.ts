import { redirect } from "next/navigation";
import { homeRouteForRole, normalizeRole, type AppRole } from "@/lib/roleRoutes";
import { getServerSupabase } from "./server";

export interface AuthorizedUserInfo {
  ownerName: string;
  email: string;
  role: AppRole;
}

/**
 * Server Component guard: verifies a Supabase session exists and matches expectedRole,
 * redirecting to /login or the user's own role home otherwise.
 */
export async function requireServerRole(expectedRole: AppRole): Promise<AuthorizedUserInfo> {
  const supabase = await getServerSupabase();
  if (!supabase) {
    redirect("/login");
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    redirect("/login");
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("role, owner_name")
    .eq("id", user.id)
    .maybeSingle();

  const role = normalizeRole(profile?.role);
  if (role !== expectedRole) {
    redirect(homeRouteForRole(role));
  }

  const fallbackName = expectedRole === "admin" ? "Admin" : expectedRole === "pendamping" ? "Pendamping" : "Pemilik";
  const metaName = typeof user.user_metadata?.owner_name === "string" ? user.user_metadata.owner_name.trim() : "";

  return {
    ownerName: profile?.owner_name || metaName || user.email || fallbackName,
    email: user.email ?? "",
    role,
  };
}
