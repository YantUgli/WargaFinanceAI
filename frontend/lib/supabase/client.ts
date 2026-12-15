import { createBrowserClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import { getSupabaseConfig } from "./config";

let browserClient: SupabaseClient | null = null;

/**
 * Returns a singleton browser Supabase client, or null when Supabase env vars
 * are not configured.
 */
export function getBrowserSupabase(): SupabaseClient | null {
  if (browserClient) {
    return browserClient;
  }

  const config = getSupabaseConfig();
  if (!config) {
    return null;
  }

  browserClient = createBrowserClient(config.url, config.publishableKey);
  return browserClient;
}
