import { NextRequest, NextResponse } from "next/server";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";



function reply(code: string, status: number) {
  return NextResponse.json({ code }, { status, headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: NextRequest) {
  try {
    // Only same-origin JSON requests from the signed-in browser are accepted.
    const origin = request.headers.get("origin");
    const host = request.headers.get("host") ?? new URL(request.url).host;
    if (!origin || new URL(origin).host !== host ||
        request.headers.get("sec-fetch-site") === "cross-site" ||
        !request.headers.get("content-type")?.includes("application/json")) {
      return reply("ACCESS_DENIED", 403);
    }
    const body: unknown = await request.json().catch(() => null);
    const token = body && typeof body === "object" && "password" in body ? body.password : null;
    if (typeof token !== "string" || token.length < 1 || new TextEncoder().encode(token).length > 72) {
      return reply("INVALID_PASSWORD", 400);
    }

    const supabase = await createClient();
    const { data: { user }, error: userError } = await supabase.auth.getUser();
    if (userError || !user || !user.phone) {
      return reply("ACCESS_DENIED", 401);
    }
    const phone = "+" + user.phone.replace(/^\+/, "");
    const { data: profile, error: profileError } = await supabase.from("profiles")
      .select("id, role, is_active, phone").eq("id", user.id).maybeSingle();
    if (profileError || !profile || profile.role !== "customer" || !profile.is_active || profile.phone !== phone) {
      return reply("ACCESS_DENIED", 403);
    }

    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
    const secret = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!url || !publishableKey || !secret) return reply("SERVER_ERROR", 500);
    const authOptions = { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false };

    // Independent Auth client: verifying the password never replaces the browser session.
    const verifier = createSupabaseClient(url, publishableKey, { auth: authOptions });
    const { data: verified, error: verifyError } = await verifier.auth.signInWithPassword({
      phone, password: token,
    });
    if (verifyError?.status === 429) return reply("RATE_LIMIT", 429);
    if (verifyError || !verified.session || verified.user?.id !== user.id) {
      return reply("INVALID_PASSWORD", 400);
    }

    // No user ID or phone from the request body is trusted. Never expose this key.
    const privileged = createSupabaseClient(url, secret, { auth: authOptions });
    const { error: deleteError } = await privileged.rpc("server_delete_customer_account", {
      p_customer_id: user.id, p_verified_phone: phone,
    });
    if (deleteError) {
      console.error("Account deletion failed", { code: deleteError.code });
      // A failed database transaction leaves the account intact.
      return reply("DELETE_FAILED", 500);
    }

    // The account is already deleted; a cookie cleanup error must not report deletion failure.
    try { await supabase.auth.signOut({ scope: "local" }); } catch { /* browser also clears its session */ }
    return NextResponse.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return reply("SERVER_ERROR", 500);
  }
}
