export type AuthContext = "login" | "register" | "logout";

interface ErrorLike {
  code?: unknown;
  status?: unknown;
  name?: unknown;
  message?: unknown;
}

const FALLBACK_MESSAGES: Record<AuthContext, string> = {
  login: "Gagal masuk ke akun. Silakan coba lagi sebentar lagi.",
  register: "Pendaftaran belum berhasil. Silakan coba lagi sebentar lagi.",
  logout: "Gagal keluar dari sesi. Silakan coba lagi.",
};

/**
 * Maps Supabase auth errors and network failures to plain, jargon-free Indonesian.
 */
export function mapSupabaseAuthError(error: unknown, context: AuthContext): string {
  if (typeof navigator !== "undefined" && navigator.onLine === false) {
    return "Tidak ada sambungan internet. Periksa jaringan Anda lalu coba lagi.";
  }

  const err = (error && typeof error === "object" ? error : {}) as ErrorLike;
  const code = typeof err.code === "string" ? err.code.toLowerCase() : "";
  const status = typeof err.status === "number" ? err.status : undefined;
  const name = typeof err.name === "string" ? err.name.toLowerCase() : "";
  const message =
    typeof error === "string"
      ? error.toLowerCase()
      : typeof err.message === "string"
        ? err.message.toLowerCase()
        : "";

  if (
    status === 0 ||
    name.includes("retryablefetch") ||
    /failed to fetch|fetch failed|networkerror|load failed|network request failed|unable to connect|err_internet_disconnected|network/.test(
      message
    )
  ) {
    return "Tidak ada sambungan internet. Periksa jaringan Anda lalu coba lagi.";
  }

  if (
    code === "user_already_exists" ||
    code === "email_exists" ||
    /already registered|already exists|already been registered|email.*taken/.test(message)
  ) {
    return "Email sudah terdaftar. Silakan masuk atau gunakan email lain.";
  }

  if (
    code === "weak_password" ||
    /weak password|password should be|password.*at least/.test(message)
  ) {
    return "Password terlalu lemah. Gunakan minimal 6 karakter dengan gabungan huruf dan angka.";
  }

  if (
    code === "email_address_invalid" ||
    /invalid email|unable to validate email|email.*invalid/.test(message)
  ) {
    return "Format email belum benar. Contoh: sari@gmail.com";
  }

  if (
    code === "invalid_credentials" ||
    /invalid login credentials|invalid credentials/.test(message)
  ) {
    return "Email atau password salah. Silakan periksa kembali.";
  }

  if (code === "email_not_confirmed" || /email not confirmed/.test(message)) {
    return "Email Anda belum dikonfirmasi. Periksa kotak masuk email Anda.";
  }

  if (
    code === "over_request_rate_limit" ||
    code === "over_email_send_rate_limit" ||
    status === 429 ||
    /rate limit|too many requests|for security purposes/.test(message)
  ) {
    return "Terlalu banyak percobaan. Tunggu sebentar lalu coba lagi.";
  }

  if (code === "signup_disabled" || /signups? not allowed|signup disabled/.test(message)) {
    return "Pendaftaran akun baru sedang ditutup sementara.";
  }

  return FALLBACK_MESSAGES[context];
}
