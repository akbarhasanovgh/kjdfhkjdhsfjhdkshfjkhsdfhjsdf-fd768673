import { Link, useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import { useAuth } from "@/lib/auth";
import { useProfile } from "@/hooks/useProfile";
import { useAvatarOptions } from "@/hooks/useAvatarOptions";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { HoverCard, HoverCardContent, HoverCardTrigger } from "@/components/ui/hover-card";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { useResponsive } from "@/hooks/useResponsive";
import { Settings, MessageSquare, FileText, Crown, LogOut, Send } from "lucide-react";
import { cn } from "@/lib/utils";
import { supabase } from "@/integrations/supabase/client";
import { CustomIcon } from "@/components/CustomIcon";
import type { IconKey } from "@/hooks/useCustomIcons";

const FEEDBACK_MONTHLY_LIMIT = 10;
const TELEGRAM_SUPPORT_URL = "https://t.me/edupath_support";

interface MenuItem {
  to?: string;
  onClick?: () => void;
  icon: typeof Settings;
  iconKey: IconKey;
  label: string;
}

export function ProfileMenu() {
  const { user, signOut } = useAuth();
  const { profile } = useProfile();
  const { data: avatarOptions } = useAvatarOptions();
  const avatarPosition =
    avatarOptions?.find((a) => a.image_url === profile?.avatar_url)?.object_position || "center";
  const navigate = useNavigate();
  const { toast } = useToast();
  const { isMobile, isTouchDevice } = useResponsive();
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [sending, setSending] = useState(false);
  const [monthlyCount, setMonthlyCount] = useState<number | null>(null);

  const remaining = monthlyCount === null ? null : Math.max(0, FEEDBACK_MONTHLY_LIMIT - monthlyCount);
  const limitReached = remaining !== null && remaining <= 0;

  // Load monthly count whenever the dialog opens
  useEffect(() => {
    if (!feedbackOpen || !user) return;
    let cancelled = false;
    (async () => {
      const { data, error } = await supabase.rpc("get_my_monthly_feedback_count");
      if (!cancelled && !error) setMonthlyCount(typeof data === "number" ? data : 0);
    })();
    return () => {
      cancelled = true;
    };
  }, [feedbackOpen, user]);

  if (!user) return null;

  const profileName = profile?.full_name || user.email?.split("@")[0] || "Foydalanuvchi";
  const profileInitial = profileName.charAt(0).toUpperCase();

  const items: MenuItem[] = [
    { to: "/settings", icon: Settings, iconKey: "profile.settings", label: "Sozlamalar" },
    { onClick: () => setFeedbackOpen(true), icon: MessageSquare, iconKey: "profile.feedback", label: "Fikr bildirish" },
    { to: "/portfolio", icon: FileText, iconKey: "profile.portfolio", label: "Portfolio" },
    { to: "/pricing", icon: Crown, iconKey: "profile.subscription", label: "Obuna" },
  ];


  const submitFeedback = async () => {
    if (feedback.trim().length < 3) {
      toast({ title: "Iltimos, fikringizni yozing", variant: "destructive" });
      return;
    }
    if (limitReached) {
      window.open(TELEGRAM_SUPPORT_URL, "_blank", "noopener,noreferrer");
      return;
    }
    setSending(true);
    try {
      const { error } = await supabase.from("user_feedback").insert({
        user_id: user.id,
        user_email: user.email ?? null,
        user_name: profileName,
        message: feedback.trim().slice(0, 4000),
      });
      if (error) throw error;
      toast({ title: "Rahmat!", description: "Fikringiz yuborildi. Tez orada javob beramiz." });
      setFeedback("");
      setMonthlyCount((c) => (c ?? 0) + 1);
      setFeedbackOpen(false);
    } catch (e: any) {
      toast({
        title: "Yuborib bo'lmadi",
        description: e?.message ?? "Qayta urinib ko'ring",
        variant: "destructive",
      });
    } finally {
      setSending(false);
    }
  };

  const usePopover = isMobile || isTouchDevice;

  const Trigger = (
    <button
      onClick={usePopover ? undefined : () => navigate("/profile")}
      className={cn(
        "ml-0.5 h-9 w-9 rounded-full overflow-hidden",
        "ring-1 ring-border/60 hover:ring-foreground/30",
        "transition-all duration-200 active:scale-95"
      )}
      aria-label="Profil"
    >
      <Avatar className="h-9 w-9">
        {profile?.avatar_url ? (
          <AvatarImage
            src={profile.avatar_url}
            alt={profileName}
            className="object-cover"
            style={{ objectPosition: avatarPosition }}
          />
        ) : null}
        <AvatarFallback className="bg-gradient-to-br from-accent to-accent/70 text-accent-foreground font-semibold text-[13px]">
          {profileInitial}
        </AvatarFallback>
      </Avatar>
    </button>
  );

  const MenuPanel = (
    <div className="w-72 p-2">
      {/* Header — user identity */}
      <Link
        to="/profile"
        className="flex items-center gap-3 p-2.5 rounded-xl hover:bg-foreground/[0.04] transition-colors"
      >
        <Avatar className="h-10 w-10">
          {profile?.avatar_url ? (
            <AvatarImage
              src={profile.avatar_url}
              alt={profileName}
              className="object-cover"
              style={{ objectPosition: avatarPosition }}
            />
          ) : null}
          <AvatarFallback className="bg-gradient-to-br from-accent to-accent/70 text-accent-foreground font-semibold">
            {profileInitial}
          </AvatarFallback>
        </Avatar>
        <div className="min-w-0 flex-1">
          <div className="text-[14px] font-semibold tracking-tight truncate">
            {profileName}
          </div>
          <div className="text-[12px] text-muted-foreground truncate">
            {user.email}
          </div>
        </div>
      </Link>

      <div className="my-1.5" />

      {/* Menu items */}
      <div className="space-y-0.5">
        {items.map((item) => {
          const content = (
            <>
              <div className="h-8 w-8 rounded-lg flex items-center justify-center shrink-0 bg-secondary group-hover:bg-secondary/80 transition-colors">
                <CustomIcon
                  iconKey={item.iconKey}
                  fallback={item.icon}
                  className="h-4 w-4 text-muted-foreground group-hover:text-foreground transition-colors"
                  strokeWidth={2}
                />
              </div>
              <span className="text-[13.5px] font-medium tracking-tight">
                {item.label}
              </span>
            </>
          );
          const className =
            "group flex items-center gap-3 px-2 py-2 rounded-xl hover:bg-foreground/[0.04] transition-colors w-full text-left";

          if (item.to) {
            return (
              <Link key={item.label} to={item.to} className={className}>
                {content}
              </Link>
            );
          }
          return (
            <button key={item.label} onClick={item.onClick} className={className}>
              {content}
            </button>
          );
        })}
      </div>

      <div className="my-1.5" />

      <button
        onClick={() => signOut()}
        className="flex items-center gap-3 px-2 py-2 rounded-xl hover:bg-destructive/10 transition-colors w-full text-left text-destructive"
      >
        <div className="h-8 w-8 rounded-lg flex items-center justify-center shrink-0 bg-destructive/10">
          <CustomIcon iconKey="profile.logout" fallback={LogOut} className="h-4 w-4" strokeWidth={2.2} />
        </div>
        <span className="text-[13.5px] font-medium tracking-tight">
          Chiqish
        </span>
      </button>
    </div>
  );

  return (
    <>
      {usePopover ? (
        <Popover>
          <PopoverTrigger asChild>{Trigger}</PopoverTrigger>
          <PopoverContent
            align="end"
            sideOffset={8}
            className="p-0 rounded-2xl border-border/60 shadow-2xl overflow-hidden bg-popover"
          >
            {MenuPanel}
          </PopoverContent>
        </Popover>
      ) : (
        <HoverCard openDelay={120} closeDelay={150}>
          <HoverCardTrigger asChild>{Trigger}</HoverCardTrigger>
          <HoverCardContent
            align="end"
            sideOffset={8}
            className="p-0 rounded-2xl border-border/60 shadow-2xl overflow-hidden bg-popover"
          >
            {MenuPanel}
          </HoverCardContent>
        </HoverCard>
      )}

      <Dialog open={feedbackOpen} onOpenChange={setFeedbackOpen}>
        <DialogContent className="sm:max-w-md rounded-2xl">
          <DialogHeader>
            <DialogTitle>Fikr bildirish</DialogTitle>
            <DialogDescription>
              Platformani yaxshilashga yordam bering. Taklif yoki muammoni yozing.
            </DialogDescription>
          </DialogHeader>

          {limitReached ? (
            <div className="rounded-xl border border-border/60 bg-muted/40 p-4 text-sm space-y-3">
              <p className="font-medium">
                Bu oy uchun {FEEDBACK_MONTHLY_LIMIT}/10 fikr-mulohaza limiti tugadi.
              </p>
              <p className="text-muted-foreground">
                Iltimos, keyingi oygacha kutib turing yoki bevosita Telegram orqali qo'llab-quvvatlash xizmatiga yozing.
              </p>
            </div>
          ) : (
            <>
              <Textarea
                value={feedback}
                onChange={(e) => setFeedback(e.target.value)}
                placeholder="Sizning fikringiz..."
                maxLength={4000}
                className="min-h-[140px] rounded-xl resize-none"
              />
              <div className="flex items-center justify-between text-[12px] text-muted-foreground -mt-1">
                <a
                  href={TELEGRAM_SUPPORT_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 hover:text-foreground transition-colors"
                >
                  <Send className="h-3.5 w-3.5" />
                  Telegram qo'llab-quvvatlash
                </a>
                {remaining !== null && (
                  <span>{remaining}/{FEEDBACK_MONTHLY_LIMIT} qoldi (bu oy)</span>
                )}
              </div>
            </>
          )}

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setFeedbackOpen(false)}
              className="rounded-full"
            >
              Bekor qilish
            </Button>
            {limitReached ? (
              <Button
                onClick={() => window.open(TELEGRAM_SUPPORT_URL, "_blank", "noopener,noreferrer")}
                className="rounded-full"
              >
                <Send className="h-4 w-4 mr-1.5" />
                Telegram'ga o'tish
              </Button>
            ) : (
              <Button
                onClick={submitFeedback}
                disabled={sending || feedback.trim().length < 3}
                className="rounded-full"
              >
                {sending ? "Yuborilmoqda..." : "Yuborish"}
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
