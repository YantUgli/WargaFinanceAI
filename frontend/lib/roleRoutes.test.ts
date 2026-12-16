import { describe, expect, it } from "vitest";
import { homeRouteForRole, normalizeRole, routeForRole } from "./roleRoutes";

describe("normalizeRole", () => {
  it("keeps known roles and falls back to pemilik", () => {
    expect(normalizeRole("pemilik")).toBe("pemilik");
    expect(normalizeRole("pendamping")).toBe("pendamping");
    expect(normalizeRole("admin")).toBe("admin");
    expect(normalizeRole("superuser")).toBe("pemilik");
    expect(normalizeRole(null)).toBe("pemilik");
    expect(normalizeRole(undefined)).toBe("pemilik");
  });
});

describe("homeRouteForRole", () => {
  it("maps each role to its own root route", () => {
    expect(homeRouteForRole("pemilik")).toBe("/");
    expect(homeRouteForRole("pendamping")).toBe("/pendamping");
    expect(homeRouteForRole("admin")).toBe("/admin");
  });
});

describe("routeForRole", () => {
  it("allows /, /login, and /register when signed out, and sends protected routes to /login", () => {
    expect(routeForRole(null, "/")).toBeNull();
    expect(routeForRole(null, "/login")).toBeNull();
    expect(routeForRole(null, "/register")).toBeNull();
    expect(routeForRole(null, "/pendamping")).toBe("/login");
    expect(routeForRole(null, "/pendamping/laporan/123")).toBe("/login");
    expect(routeForRole(null, "/admin")).toBe("/login");
    expect(routeForRole(null, "/admin/materi")).toBe("/login");
  });

  it("keeps pemilik on / and redirects auth, pendamping, and admin paths to /", () => {
    expect(routeForRole("pemilik", "/")).toBeNull();
    expect(routeForRole("pemilik", "/login")).toBe("/");
    expect(routeForRole("pemilik", "/register")).toBe("/");
    expect(routeForRole("pemilik", "/pendamping")).toBe("/");
    expect(routeForRole("pemilik", "/pendamping/laporan")).toBe("/");
    expect(routeForRole("pemilik", "/admin")).toBe("/");
    expect(routeForRole("pemilik", "/admin/materi")).toBe("/");
  });

  it("keeps pendamping on /pendamping* and redirects other app routes to /pendamping", () => {
    expect(routeForRole("pendamping", "/pendamping")).toBeNull();
    expect(routeForRole("pendamping", "/pendamping/")).toBeNull();
    expect(routeForRole("pendamping", "/pendamping/laporan/abc")).toBeNull();
    expect(routeForRole("pendamping", "/")).toBe("/pendamping");
    expect(routeForRole("pendamping", "/login")).toBe("/pendamping");
    expect(routeForRole("pendamping", "/register")).toBe("/pendamping");
    expect(routeForRole("pendamping", "/admin")).toBe("/pendamping");
  });

  it("keeps admin on /admin* and redirects other app routes to /admin", () => {
    expect(routeForRole("admin", "/admin")).toBeNull();
    expect(routeForRole("admin", "/admin/materi")).toBeNull();
    expect(routeForRole("admin", "/")).toBe("/admin");
    expect(routeForRole("admin", "/login")).toBe("/admin");
    expect(routeForRole("admin", "/register")).toBe("/admin");
    expect(routeForRole("admin", "/pendamping")).toBe("/admin");
  });

  it("matches section prefixes on segment boundaries only", () => {
    expect(routeForRole(null, "/pendampingan")).toBeNull();
    expect(routeForRole("pemilik", "/admin-info")).toBeNull();
    expect(routeForRole(null, "/admin/?next=1")).toBe("/login");
  });
});
