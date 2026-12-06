import { createBrowserClient } from "@supabase/ssr";
import { getEnv, supabaseConfigured } from "@/config/env";

export function createBrowserSupabase() {
  const env = getEnv();
  if (!supabaseConfigured(env)) return null;
  return createBrowserClient(env.supabaseUrl, env.supabaseAnonKey);
}
