// Telegram Login Widget verifier — verifies HMAC-SHA256 signature, finds-or-creates Supabase user, returns session
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const SYNTHETIC_DOMAIN = "telegram.edupath.uz";
const MAX_AUTH_AGE_SECONDS = 86400; // 24h — Telegram recommends rejecting older payloads

interface TelegramAuthPayload {
  id: number;
  first_name?: string;
  last_name?: string;
  username?: string;
  photo_url?: string;
  auth_date: number;
  hash: string;
}

async function sha256(text: string): Promise<Uint8Array> {
  const data = new TextEncoder().encode(text);
  const hash = await crypto.subtle.digest("SHA-256", data);
  return new Uint8Array(hash);
}

async function hmacSha256Hex(key: Uint8Array, message: string): Promise<string> {
  const cryptoKey = await crypto.subtle.importKey(
    "raw",
    key,
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const sig = await crypto.subtle.sign(
    "HMAC",
    cryptoKey,
    new TextEncoder().encode(message),
  );
  return Array.from(new Uint8Array(sig))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

async function verifyTelegramAuth(
  payload: TelegramAuthPayload,
  botToken: string,
): Promise<boolean> {
  const { hash, ...rest } = payload;
  // Build data-check-string: sorted key=value pairs joined by \n
  const dataCheckString = Object.entries(rest)
    .filter(([, v]) => v !== undefined && v !== null && v !== "")
    .map(([k, v]) => `${k}=${v}`)
    .sort()
    .join("\n");

  const secretKey = await sha256(botToken);
  const computedHash = await hmacSha256Hex(secretKey, dataCheckString);
  return computedHash === hash;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const botToken = Deno.env.get("TELEGRAM_BOT_TOKEN");
    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

    if (!botToken || !supabaseUrl || !serviceRoleKey) {
      return new Response(
        JSON.stringify({ error: "Server konfiguratsiya xatosi" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    const payload = (await req.json()) as TelegramAuthPayload;

    if (!payload?.id || !payload?.hash || !payload?.auth_date) {
      return new Response(
        JSON.stringify({ error: "Noto'g'ri Telegram ma'lumotlari" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    // Verify auth_date is recent
    const ageSeconds = Math.floor(Date.now() / 1000) - payload.auth_date;
    if (ageSeconds > MAX_AUTH_AGE_SECONDS || ageSeconds < -300) {
      return new Response(
        JSON.stringify({ error: "Telegram sessiyasi muddati tugagan, qaytadan urinib ko'ring" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    // Verify HMAC
    const isValid = await verifyTelegramAuth(payload, botToken);
    if (!isValid) {
      return new Response(
        JSON.stringify({ error: "Telegram imzosi noto'g'ri" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    const admin = createClient(supabaseUrl, serviceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    const syntheticEmail = `tg_${payload.id}@${SYNTHETIC_DOMAIN}`;
    // Deterministic password derived from telegram id + bot token (not exposed to user; only used for grant-session login)
    const derivedPasswordSource = `${payload.id}:${botToken}`;
    const derivedPasswordBytes = await sha256(derivedPasswordSource);
    const derivedPassword = Array.from(derivedPasswordBytes)
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");

    const fullName = [payload.first_name, payload.last_name]
      .filter(Boolean)
      .join(" ")
      .trim() || (payload.username ?? `Telegram ${payload.id}`);

    // Try to find existing user
    let userId: string | null = null;
    {
      const { data: existing } = await admin
        .from("profiles")
        .select("user_id")
        .eq("email", syntheticEmail)
        .maybeSingle();
      if (existing?.user_id) userId = existing.user_id;
    }

    if (!userId) {
      // Create new user
      const { data: created, error: createErr } = await admin.auth.admin.createUser({
        email: syntheticEmail,
        password: derivedPassword,
        email_confirm: true,
        user_metadata: {
          full_name: fullName,
          avatar_url: payload.photo_url ?? null,
          telegram_id: payload.id,
          telegram_username: payload.username ?? null,
          provider: "telegram",
        },
      });
      if (createErr || !created?.user) {
        return new Response(
          JSON.stringify({ error: createErr?.message ?? "Foydalanuvchi yaratilmadi" }),
          { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } },
        );
      }
      userId = created.user.id;
    } else {
      // Reset password to derived value (in case it drifted) so signInWithPassword always works
      await admin.auth.admin.updateUserById(userId, {
        password: derivedPassword,
        user_metadata: {
          full_name: fullName,
          avatar_url: payload.photo_url ?? null,
          telegram_id: payload.id,
          telegram_username: payload.username ?? null,
          provider: "telegram",
        },
      });
    }

    // Sign in with the derived password to get session tokens
    const userClient = createClient(supabaseUrl, serviceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });
    const { data: signInData, error: signInErr } = await userClient.auth.signInWithPassword({
      email: syntheticEmail,
      password: derivedPassword,
    });

    if (signInErr || !signInData?.session) {
      return new Response(
        JSON.stringify({ error: signInErr?.message ?? "Sessiya olinmadi" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    return new Response(
      JSON.stringify({
        access_token: signInData.session.access_token,
        refresh_token: signInData.session.refresh_token,
        user_id: userId,
      }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Kutilmagan xato";
    return new Response(
      JSON.stringify({ error: msg }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  }
});
