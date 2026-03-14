import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, serviceRoleKey);

    // 1. Clean up activity logs older than 90 days
    const activityCutoff = new Date();
    activityCutoff.setDate(activityCutoff.getDate() - 90);

    const { data: activityData, error: activityError } = await supabase
      .from("user_activity")
      .delete()
      .lt("created_at", activityCutoff.toISOString())
      .select("id");

    if (activityError) throw activityError;

    // 2. Clean up email verifications older than 24 hours
    const emailCutoff = new Date();
    emailCutoff.setHours(emailCutoff.getHours() - 24);

    const { data: emailData, error: emailError } = await supabase
      .from("email_verifications")
      .delete()
      .lt("created_at", emailCutoff.toISOString())
      .select("id");

    if (emailError) throw emailError;

    const activityDeleted = activityData?.length || 0;
    const emailDeleted = emailData?.length || 0;

    console.log(`[Cleanup] Deleted ${activityDeleted} old activity logs, ${emailDeleted} old email verifications`);

    return new Response(
      JSON.stringify({ success: true, activity_deleted: activityDeleted, email_verifications_deleted: emailDeleted }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (err) {
    console.error("[Cleanup] Error:", err);
    return new Response(
      JSON.stringify({ success: false, error: err.message }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
