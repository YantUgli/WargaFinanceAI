export type AppRole = "pemilik" | "pendamping" | "admin";

/**
 * Coerces an untrusted or nullable role value to a valid AppRole, defaulting to "pemilik".
 */
export function normalizeRole(value: unknown): AppRole {
  if (value === "pendamping" || value === "admin" || value === "pemilik") {
    return value;
  }
  return "pemilik";
}

/**
 * Returns the landing route owned by the given role.
 */
export function homeRouteForRole(role: AppRole): string {
  switch (role) {
    case "pendamping":
      return "/pendamping";
    case "admin":
      return "/admin";
    case "pemilik":
    default:
      return "/";
  }
}

function normalizePath(path: string): string {
  const withoutQuery = path.split("?")[0]?.split("#")[0] ?? "/";
  if (!withoutQuery) return "/";
  if (withoutQuery.length > 1 && withoutQuery.endsWith("/")) {
    return withoutQuery.slice(0, -1);
  }
  return withoutQuery;
}

function matchesSection(path: string, prefix: string): boolean {
  return path === prefix || path.startsWith(`${prefix}/`);
}

/**
 * Pure route guard for middleware and client redirects.
 * Returns null when the path is allowed for the role (or null for signed-out),
 * or returns the redirect path when the user must be sent elsewhere.
 */
export function routeForRole(role: AppRole | null | undefined, path: string): string | null {
  const cleanPath = normalizePath(path);

  if (!role) {
    if (matchesSection(cleanPath, "/pendamping") || matchesSection(cleanPath, "/admin")) {
      return "/login";
    }
    return null;
  }

  const home = homeRouteForRole(role);

  if (matchesSection(cleanPath, "/login") || matchesSection(cleanPath, "/register")) {
    return home;
  }

  if (cleanPath === "/") {
    return role === "pemilik" ? null : home;
  }

  if (matchesSection(cleanPath, "/pendamping")) {
    return role === "pendamping" ? null : home;
  }

  if (matchesSection(cleanPath, "/admin")) {
    return role === "admin" ? null : home;
  }

  return null;
}
