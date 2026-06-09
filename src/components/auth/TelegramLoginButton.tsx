import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";

interface TelegramUser {
  id: number;
  first_name?: string;
  last_name?: string;
  username?: string;
  photo_url?: string;
  auth_date: number;
  hash: string;
}

declare global {
  interface Window {
    onTelegramAuth?: (user: TelegramUser) => void;
  }
}

const BOT_USERNAME = "edupath_authbot";

interface Props {
  referralCode?: string;
  disabled?: boolean;
  disabledReason?: string;
}

export function TelegramLoginButton({ referralCode, disabled = false, disabledReason }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();
  const [verifying, setVerifying] = useState(false);

  // Keep latest disabled flag accessible inside the auth callback without re-injecting the widget
  const disabledRef = useRef(disabled);
  const disabledReasonRef = useRef(disabledReason);
  useEffect(() => {
    disabledRef.current = disabled;
    disabledReasonRef.current = disabledReason;
  }, [disabled, disabledReason]);

  useEffect(() => {
    window.onTelegramAuth = async (user: TelegramUser) => {
      if (disabledRef.current) {
        toast.error(disabledReasonRef.current || "Davom etish uchun shartlarga rozilik bering");
        return;
      }
      setVerifying(true);
      try {
        const { data, error } = await supabase.functions.invoke("telegram-auth", {
          body: user,
        });

        if (error || !data?.access_token) {
          throw new Error(data?.error || error?.message || "Telegram orqali kirish muvaffaqiyatsiz");
        }

        const { error: sessionErr } = await supabase.auth.setSession({
          access_token: data.access_token,
          refresh_token: data.refresh_token,
        });

        if (sessionErr) throw sessionErr;

        // Process referral if present (only fires once because process_referral checks duplicates)
        if (referralCode && data.user_id) {
          try {
            await supabase.rpc("process_referral", {
              referral_code_input: referralCode,
              new_user_id: data.user_id,
            });
          } catch {
            // non-blocking
          }
        }

        // New users go through the welcome splash; returning users go home.
        const { data: profile } = await supabase
          .from("profiles")
          .select("onboarding_completed")
          .eq("user_id", data.user_id)
          .maybeSingle();

        toast.success("Telegram orqali muvaffaqiyatli kirdingiz");
        navigate(profile?.onboarding_completed ? "/home" : "/hello");
      } catch (err) {
        const msg = err instanceof Error ? err.message : "Telegram orqali kirish muvaffaqiyatsiz";
        toast.error(msg);
      } finally {
        setVerifying(false);
      }
    };

    // Inject the Telegram widget script
    const container = containerRef.current;
    if (!container) return;

    container.innerHTML = "";
    const script = document.createElement("script");
    script.src = "https://telegram.org/js/telegram-widget.js?23";
    script.async = true;
    script.setAttribute("data-telegram-login", BOT_USERNAME);
    script.setAttribute("data-size", "large");
    script.setAttribute("data-radius", "0");
    script.setAttribute("data-onauth", "onTelegramAuth(user)");
    script.setAttribute("data-request-access", "write");
    container.appendChild(script);

    return () => {
      delete window.onTelegramAuth;
    };
  }, [navigate, referralCode]);

  return (
    <div className="flex flex-col items-center gap-3">
      <div
        className="relative"
        onClickCapture={(e) => {
          if (disabled) {
            e.preventDefault();
            e.stopPropagation();
            toast.error(disabledReason || "Davom etish uchun shartlarga rozilik bering");
          }
        }}
      >
        <div
          ref={containerRef}
          className={`flex justify-center min-h-[40px] transition-opacity ${
            disabled ? "opacity-50 pointer-events-none select-none" : ""
          }`}
          aria-disabled={disabled}
        />
        {disabled && (
          <div className="absolute inset-0 cursor-not-allowed" aria-hidden="true" />
        )}
      </div>
      {verifying && (
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="w-4 h-4 animate-spin" />
          Telegram tasdiqlanmoqda...
        </div>
      )}
    </div>
  );
}
