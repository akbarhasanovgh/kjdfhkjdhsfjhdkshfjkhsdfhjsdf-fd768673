import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.4";
import { Resend } from "npm:resend@2.0.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

const resend = new Resend(Deno.env.get("RESEND_API_KEY"));

serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseAdmin = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    const { action, email, code } = await req.json();

    if (action === "check-email") {
      // Efficient O(1) lookup via profiles table instead of expensive listUsers() scan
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
      // Generate 6-digit OTP
      const otp = Math.floor(100000 + Math.random() * 900000).toString();

      // Delete old codes for this email
      await supabaseAdmin
        .from("email_verifications")
        .delete()
        .eq("email", email);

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
      // Check the code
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
