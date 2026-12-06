import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { getEnv, supabaseConfigured } from "@/config/env";

export async function createServerSupabase() {
  const env = getEnv();
  if (!supabaseConfigured(env)) return null;
  const cookieStore = await cookies();
  return createServerClient(env.supabaseUrl, env.supabaseAnonKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => {
            cookieStore.set(name, value, options);
          });
        } catch {
          // Server Components cannot always write cookies. The proxy refreshes the session.
        }
      },
    },
  });
}
