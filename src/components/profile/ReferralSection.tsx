import { useState } from "react";
import { useReferrals } from "@/hooks/useReferrals";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import {
  Copy, Check, Users, Gift, Share2, Zap, LayoutGrid, AlertTriangle, Sparkles
} from "lucide-react";
import { cn } from "@/lib/utils";

const MILESTONES = [
  { count: 5, label: "5 do'st", icon: "🎨", description: "\"Referralist\" maxsus avatar" },
  { count: 10, label: "10 do'st", icon: "🏅", description: "Referral Bronze badge" },
  { count: 50, label: "50 do'st", icon: "🏆", description: "Champion avatar + Gold badge" },
  { count: 100, label: "100 do'st", icon: "👑", description: "1 oylik Scholar + Platinum badge" },
];

export function ReferralSection() {
  const { referralCode, referralLink, referralCount, rewards } = useReferrals();
  const [copied, setCopied] = useState(false);

  const copyLink = async () => {
    if (!referralLink) return;
    await navigator.clipboard.writeText(referralLink);
    setCopied(true);
    toast.success("Havola nusxalandi!");
    setTimeout(() => setCopied(false), 2000);
  };

  const shareLink = async () => {
    if (!referralLink) return;
    if (navigator.share) {
      try {
        await navigator.share({
          title: "EduPath ga qo'shiling!",
          text: "Men EduPath da universitetga tayyorlanmoqdaman. Siz ham qo'shiling!",
          url: referralLink,
        });
      } catch {}
    } else {
      copyLink();
    }
  };

  const nextMilestone = MILESTONES.find(m => referralCount < m.count) || MILESTONES[MILESTONES.length - 1];
  const progressToNext = Math.min(100, (referralCount / nextMilestone.count) * 100);

  return (
    <div className="relative rounded-[2rem] bg-card/70 backdrop-blur-xl border border-border/60 shadow-[0_10px_40px_-20px_hsl(var(--foreground)/0.12)] overflow-hidden">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-60"
        style={{ background: "radial-gradient(ellipse 70% 60% at 0% 0%, hsl(var(--primary) / 0.10), transparent 70%)" }}
      />

      <div className="relative p-6 sm:p-7">
        {/* Header */}
        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-2xl bg-gradient-to-br from-primary/20 to-primary/5 ring-1 ring-inset ring-primary/20 flex items-center justify-center">
              <Users className="h-5 w-5 text-primary" />
            </div>
            <div>
              <h3 className="text-lg font-semibold tracking-tight">Do'stlarni taklif qiling</h3>
              <p className="text-xs text-muted-foreground">Har bir taklif uchun mukofot oling</p>
            </div>
          </div>
        </div>

        {/* Per-referral reward hint */}
        <div className="rounded-2xl bg-gradient-to-br from-primary/10 to-primary/5 ring-1 ring-inset ring-primary/15 p-4 mb-5">
          <div className="flex items-start gap-3">
            <Gift className="h-4 w-4 text-primary shrink-0 mt-0.5" />
            <div className="text-sm leading-relaxed text-foreground/85">
              <span className="font-medium text-foreground">Har bir taklif uchun:</span>{" "}
              <span className="inline-flex items-center gap-1 text-primary font-medium">
                <Zap className="h-3 w-3" /> +1 AI so'rov
              </span>
              {" va "}
              <span className="inline-flex items-center gap-1 text-primary font-medium">
                <LayoutGrid className="h-3 w-3" /> +1 doska limiti
              </span>
            </div>
          </div>
        </div>

        {/* Referral Link */}
        <div className="rounded-2xl bg-muted/50 ring-1 ring-inset ring-border/50 p-4 mb-5">
          <div className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground mb-2">
            Sizning havola kodingiz
          </div>
          <div className="flex items-center gap-2">
            <code className="flex-1 text-sm font-mono font-medium truncate text-foreground">
              {referralCode || "..."}
            </code>
            <Button
              size="sm"
              variant="ghost"
              onClick={copyLink}
              className="h-9 w-9 p-0 rounded-full bg-card/60 hover:bg-card ring-1 ring-inset ring-border/60 shrink-0"
            >
              {copied ? <Check className="h-4 w-4 text-amber-600 dark:text-amber-400" /> : <Copy className="h-4 w-4" />}
            </Button>
            <Button
              size="sm"
              onClick={shareLink}
              className="h-9 rounded-full px-4 bg-foreground text-background hover:bg-foreground/90 shrink-0 gap-1.5 text-xs font-medium"
            >
              <Share2 className="h-3.5 w-3.5" /> Ulashish
            </Button>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-3 gap-3 mb-6">
          <div className="rounded-2xl bg-muted/40 ring-1 ring-inset ring-border/50 p-4 text-center">
            <div className="text-2xl font-semibold tracking-tight text-foreground">{referralCount}</div>
            <div className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground mt-0.5">
              Tasdiqlangan
            </div>
          </div>
          <div className="rounded-2xl bg-gradient-to-br from-primary/15 to-primary/0 ring-1 ring-inset ring-primary/20 p-4 text-center">
            <div className="text-2xl font-semibold tracking-tight text-primary">+{rewards.aiBonusRemaining}</div>
            <div className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground mt-0.5">
              AI bonus (qoldi)
            </div>
          </div>
          <div className="rounded-2xl bg-gradient-to-br from-primary/15 to-primary/0 ring-1 ring-inset ring-primary/20 p-4 text-center">
            <div className="text-2xl font-semibold tracking-tight text-primary">+{rewards.boardBonusRemaining}</div>
            <div className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground mt-0.5">
              Doska bonus (qoldi)
            </div>
          </div>
        </div>

        {/* Progress to next milestone */}
        <div className="mb-5">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-medium text-muted-foreground inline-flex items-center gap-1.5">
              <Sparkles className="h-3 w-3" />
              Keyingi maqsad: <span className="text-foreground/80">{nextMilestone.icon} {nextMilestone.label}</span>
            </span>
            <span className="text-xs font-semibold text-foreground">{referralCount}/{nextMilestone.count}</span>
          </div>
          <div className="h-1.5 rounded-full bg-foreground/10 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-primary via-primary to-primary transition-all duration-700"
              style={{ width: `${progressToNext}%` }}
            />
          </div>
        </div>

        {/* Milestones */}
        <div className="space-y-2 mb-5">
          {MILESTONES.map(m => {
            const achieved = referralCount >= m.count;
            return (
              <div
                key={m.count}
                className={cn(
                  "flex items-center gap-3 rounded-2xl p-3 ring-1 ring-inset transition-all",
                  achieved
                    ? "bg-gradient-to-r from-primary/10 to-primary/5 ring-primary/25"
                    : "bg-muted/30 ring-border/40"
                )}
              >
                <span className={cn("text-xl", !achieved && "opacity-40 grayscale")}>{m.icon}</span>
                <div className="flex-1 min-w-0">
                  <div className={cn("text-sm font-medium", achieved ? "text-foreground" : "text-foreground/60")}>
                    {m.label}
                  </div>
                  <div className="text-xs text-muted-foreground truncate">{m.description}</div>
                </div>
                {achieved && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-primary/15 px-2.5 py-1 text-[11px] font-medium text-primary ring-1 ring-inset ring-primary/25">
                    <Check className="h-3 w-3" /> Olingan
                  </span>
                )}
              </div>
            );
          })}
        </div>

        {/* Disclaimer */}
        <div className="rounded-2xl bg-amber-500/10 ring-1 ring-inset ring-amber-500/20 p-4">
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="h-4 w-4 text-amber-500 shrink-0 mt-0.5" />
            <p className="text-xs leading-relaxed text-foreground/75">
              <span className="font-medium text-foreground">Ogohlantirish:</span>{" "}
              Faqat haqiqiy foydalanuvchilarni taklif qiling. Bot yoki soxta akkauntlar aniqlansa,
              barcha mukofotlaringiz bekor qilinadi va hisobingiz cheklanishi mumkin.
            </p>
          </div>
        </div>

        <p className="text-[11px] text-muted-foreground/70 mt-3 italic text-center">
          * Har bir referral admin tomonidan tekshirilgandan keyin tasdiqlanadi.
        </p>
      </div>
    </div>
  );
}
