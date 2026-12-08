import { createClient, type User } from "npm:@supabase/supabase-js@2";

export type ServiceClient = ReturnType<typeof createClient>;

export async function authenticateRequest(request: Request): Promise<
  | { user: User; serviceClient: ServiceClient }
  | { response: Response }
> {
  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  const authorization = request.headers.get("Authorization");
  const token = authorization?.match(/^Bearer\s+(.+)$/i)?.[1];

  if (!supabaseUrl || !anonKey || !serviceRoleKey) {
    console.error("Supabase authentication is not fully configured.");
    return {
      response: jsonResponse({ error: "Account checkout is not configured. Contact the store." }, 500),
    };
  }
  if (!token) {
    return { response: jsonResponse({ error: "Sign in to continue checkout." }, 401) };
  }

  const authClient = createClient(supabaseUrl, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data, error } = await authClient.auth.getUser(token);
  if (error || !data.user) {
    return { response: jsonResponse({ error: "Your session has expired. Sign in again." }, 401) };
  }
  if (!data.user.email || !data.user.email_confirmed_at) {
    return { response: jsonResponse({ error: "Confirm your email address before checkout." }, 403) };
  }

  return {
    user: data.user,
    serviceClient: createClient(supabaseUrl, serviceRoleKey),
  };
}

export function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Headers": "authorization, apikey, content-type",
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Content-Type": "application/json",
    },
  });
}

export function corsPreflight() {
  return new Response("ok", {
    headers: {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Headers": "authorization, apikey, content-type",
      "Access-Control-Allow-Methods": "POST, OPTIONS",
    },
  });
}
