export interface SupabaseConfig {
  url: string;
  publishableKey: string;
}

/**
 * Reads public Supabase connection settings from Next.js environment variables.
 * Returns null when either value is missing or blank so the app can run without Supabase.
 */
export function getSupabaseConfig(): SupabaseConfig | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim();

  if (!url || !publishableKey) {
    return null;
  }

  return { url, publishableKey };
}

/**
 * Returns true when both public Supabase environment variables are set and non-empty.
 */
export function isSupabaseConfigured(): boolean {
  return getSupabaseConfig() !== null;
}
