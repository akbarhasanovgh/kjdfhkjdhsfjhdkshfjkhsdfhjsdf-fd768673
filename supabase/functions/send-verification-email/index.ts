import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.4";
import { Resend } from "https://esm.sh/resend@4.0.1";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

const resend = new Resend(Deno.env.get("RESEND_API_KEY"));

// Rate limit: max 3 sends per email per hour, min 60s cooldown between sends
const MAX_SENDS_PER_HOUR = 3;
const COOLDOWN_SECONDS = 60;

serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseAdmin = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    let body: Record<string, unknown>;
    try {
      body = await req.json();
    } catch {
      return new Response(JSON.stringify({ error: "Invalid JSON body" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { action, email, code } = body as { action?: string; email?: string; code?: string };

    // Validate email format
    if (email && (typeof email !== "string" || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 255)) {
      return new Response(JSON.stringify({ error: "Invalid email" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (action === "check-email") {
      if (!email) {
        return new Response(JSON.stringify({ error: "Email required" }), {
          status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      const { data, error } = await supabaseAdmin
        .from("profiles")
        .select("id")
        .eq("email", email)
        .maybeSingle();

      const exists = !error && !!data;
      return new Response(JSON.stringify({ exists }), {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (action === "send") {
      if (!email) {
        return new Response(JSON.stringify({ error: "Email required" }), {
          status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      // Rate limit check: cooldown (60s since last send)
      const { data: recentCodes } = await supabaseAdmin
        .from("email_verifications")
        .select("created_at")
        .eq("email", email)
        .gte("created_at", new Date(Date.now() - COOLDOWN_SECONDS * 1000).toISOString())
        .order("created_at", { ascending: false })
        .limit(1);

      if (recentCodes && recentCodes.length > 0) {
        return new Response(
          JSON.stringify({ error: "Please wait before requesting another code", retry_after: COOLDOWN_SECONDS }),
          { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      // Rate limit check: max sends per hour
      const { data: hourCodes } = await supabaseAdmin
        .from("email_verifications")
        .select("id")
        .eq("email", email)
        .gte("created_at", new Date(Date.now() - 3600 * 1000).toISOString());

      if (hourCodes && hourCodes.length >= MAX_SENDS_PER_HOUR) {
        return new Response(
          JSON.stringify({ error: "Too many verification attempts. Try again later.", retry_after: 3600 }),
          { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      // Generate 6-digit OTP
      const otp = Math.floor(100000 + Math.random() * 900000).toString();

      // Delete old codes for this email
      await supabaseAdmin
        .from("email_verifications")
        .delete()
        .eq("email", email)
        .lt("expires_at", new Date().toISOString());

      // Store the code
      const { error: insertError } = await supabaseAdmin
        .from("email_verifications")
        .insert({ email, code: otp });

      if (insertError) {
        throw new Error(`Failed to store verification code: ${insertError.message}`);
      }

      // Send email via Resend
      const emailResponse = await resend.emails.send({
        from: "EduPath <noreply@edupath.uz>",
        to: [email],
        subject: "Your EduPath Verification Code",
        html: `
          <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 480px; margin: 0 auto; padding: 40px 20px;">
            <div style="background: #000; padding: 20px; text-align: center;">
              <h1 style="color: #fff; font-size: 24px; margin: 0; font-weight: 900; text-transform: uppercase; letter-spacing: 2px;">EduPath</h1>
            </div>
            <div style="padding: 40px 20px; text-align: center;">
              <h2 style="font-size: 20px; font-weight: 800; margin-bottom: 8px;">Verification Code</h2>
              <p style="color: #666; margin-bottom: 30px;">Enter this code to verify your email address</p>
              <div style="background: #f5f5f5; border: 2px solid #000; padding: 20px; font-size: 36px; font-weight: 900; letter-spacing: 8px; font-family: monospace;">
                ${otp}
              </div>
              <p style="color: #999; font-size: 13px; margin-top: 30px;">This code expires in 10 minutes</p>
            </div>
          </div>
        `,
      });

      console.log("Verification email sent:", emailResponse);

      return new Response(JSON.stringify({ success: true }), {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (action === "verify") {
      if (!email || !code || typeof code !== "string" || !/^\d{6}$/.test(code)) {
        return new Response(
          JSON.stringify({ error: "Valid email and 6-digit code required" }),
          { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      const { data, error } = await supabaseAdmin
        .from("email_verifications")
        .select("*")
        .eq("email", email)
        .eq("code", code)
        .eq("verified", false)
        .gt("expires_at", new Date().toISOString())
        .maybeSingle();

      if (error || !data) {
        return new Response(
          JSON.stringify({ success: false, error: "Invalid or expired code" }),
          { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      // Mark as verified
      await supabaseAdmin
        .from("email_verifications")
        .update({ verified: true })
        .eq("id", data.id);

      return new Response(JSON.stringify({ success: true }), {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(JSON.stringify({ error: "Invalid action" }), {
      status: 400,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error: unknown) {
    console.error("Error:", error);
    const message = error instanceof Error ? error.message : "Unknown error";
    return new Response(JSON.stringify({ error: message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
