import { describe, expect, it } from "vitest";
import { mapSupabaseAuthError } from "./authErrors";

describe("mapSupabaseAuthError", () => {
  it("maps duplicate email errors in Indonesian", () => {
    expect(mapSupabaseAuthError({ code: "user_already_exists", message: "User already registered" }, "register")).toContain(
      "Email sudah terdaftar"
    );
    expect(mapSupabaseAuthError({ message: "Email already exists" }, "register")).toContain("Email sudah terdaftar");
  });

  it("maps weak password errors in Indonesian", () => {
    expect(mapSupabaseAuthError({ code: "weak_password", message: "Password should be at least 6 characters" }, "register")).toContain(
      "Password terlalu lemah"
    );
  });

  it("maps invalid credentials in Indonesian", () => {
    expect(mapSupabaseAuthError({ code: "invalid_credentials", message: "Invalid login credentials" }, "login")).toContain(
      "Email atau password salah"
    );
  });

  it("maps network / offline errors in Indonesian", () => {
    expect(mapSupabaseAuthError(new TypeError("Failed to fetch"), "login")).toContain("Tidak ada sambungan internet");
    expect(mapSupabaseAuthError({ name: "AuthRetryableFetchError", status: 0, message: "Load failed" }, "register")).toContain(
      "Tidak ada sambungan internet"
    );
  });

  it("maps rate-limit errors and unknown errors cleanly", () => {
    expect(mapSupabaseAuthError({ status: 429, message: "Too many requests" }, "login")).toContain("Terlalu banyak percobaan");
    expect(mapSupabaseAuthError({ message: "Something unexpected" }, "login")).toContain("Gagal masuk ke akun");
    expect(mapSupabaseAuthError(null, "register")).toContain("Pendaftaran belum berhasil");
  });
});
