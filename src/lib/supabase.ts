import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const globalSupabase = globalThis as unknown as {
  __ranaSupabaseClient?: SupabaseClient;
  __ranaSupabaseUrl?: string;
  __ranaSupabaseKey?: string;
};

export function isSupabaseConfigured(): boolean {
  const url = process.env.SUPABASE_URL?.trim();
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  return Boolean(url && key);
}

/**
 * Server-only Supabase admin client using SUPABASE_SERVICE_ROLE_KEY.
 * Never import this module into client components.
 */
export function getSupabaseAdmin(): SupabaseClient {
  if (typeof window !== "undefined") {
    throw new Error("getSupabaseAdmin() must only be called on the server.");
  }

  const url = process.env.SUPABASE_URL?.trim();
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();

  if (!url || !key) {
    throw new Error(
      "SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must be set to use Supabase.",
    );
  }

  if (
    !globalSupabase.__ranaSupabaseClient ||
    globalSupabase.__ranaSupabaseUrl !== url ||
    globalSupabase.__ranaSupabaseKey !== key
  ) {
    globalSupabase.__ranaSupabaseClient = createClient(url, key, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    });
    globalSupabase.__ranaSupabaseUrl = url;
    globalSupabase.__ranaSupabaseKey = key;
  }

  return globalSupabase.__ranaSupabaseClient;
}
