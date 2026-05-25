import { useState } from "react";
import { useReferrals } from "@/hooks/useReferrals";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { Copy, Check, Users, Share2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { CustomIcon } from "@/components/CustomIcon";

const MILESTONES = [
  { count: 5,   label: "5 do'st",   reward: "Maxsus 'Referralist' avatar" },
  { count: 10,  label: "10 do'st",  reward: "Bronze referral nishoni" },
  { count: 50,  label: "50 do'st",  reward: "Champion avatar + Gold nishon" },
  { count: 100, label: "100 do'st", reward: "1 oy Scholar + Platinum nishon" },
];

const BONUS_LABEL = "Har bir taklif uchun +10 lug'at so'zi va +1 jild (30 kun amal qiladi).";

export function ReferralSection() {
  const { referralCode, referralLink, referralCount, rewards } = useReferrals();
  const [copied, setCopied] = useState(false);

  const copyLink = async () => {
    if (!referralLink) return;
    await navigator.clipboard.writeText(referralLink);
    setCopied(true);
    toast.success("Havola nusxalandi");
    setTimeout(() => setCopied(false), 1800);
  };

  const shareLink = async () => {
    if (!referralLink) return;
    if (navigator.share) {
      try {
        await navigator.share({
          title: "EduPath",
          text: "EduPath — universitetga tayyorgarlik platformasi. Qo'shiling!",
          url: referralLink,
        });
      } catch {}
    } else {
      copyLink();
    }
  };

  const next = MILESTONES.find(m => referralCount < m.count) || MILESTONES[MILESTONES.length - 1];
  const progress = Math.min(100, (referralCount / next.count) * 100);

  return (
    <section className="rounded-2xl border border-border bg-card">
      {/* Header */}
      <header className="px-6 pt-6 pb-4 flex items-center gap-3">
        <div className="h-10 w-10 rounded-xl bg-secondary border border-border flex items-center justify-center">
          <CustomIcon iconKey="profile.referral" fallback={Users} className="h-[18px] w-[18px] text-foreground" strokeWidth={2} />
        </div>
        <div className="flex-1 min-w-0">
          <h3 className="text-base font-semibold tracking-tight">Do'stlarni taklif qiling</h3>
          <p className="text-xs text-muted-foreground mt-0.5">
            {BONUS_LABEL}
          </p>
        </div>
      </header>

      {/* Stats row */}
      <div className="px-6 pb-4 grid grid-cols-3 gap-2">
        <StatCell value={referralCount} label="Tasdiqlangan" />
        <StatCell value={`+${rewards.vocabWordsBonus}`} label="Lug'at so'zi (30 kun)" accent />
        <StatCell value={`+${rewards.vocabFolderBonus}`} label="Yangi jild (30 kun)" accent />
      </div>

      {/* Link */}
      <div className="px-6 pb-4">
        <div className="flex items-center gap-2 rounded-xl border border-border bg-secondary/50 px-3 h-12">
          <code className="flex-1 text-sm font-mono truncate text-foreground">
            {referralCode || "..."}
          </code>
          <Button
            size="sm"
            variant="ghost"
            onClick={copyLink}
            className="h-8 w-8 p-0 rounded-lg shrink-0"
            aria-label="Nusxalash"
          >
            {copied ? <Check className="h-4 w-4 text-primary" /> : <Copy className="h-4 w-4" />}
          </Button>
          <Button
            size="sm"
            onClick={shareLink}
            className="h-8 rounded-lg px-3 bg-foreground text-background hover:bg-foreground/90 shrink-0 gap-1.5 text-xs font-medium"
          >
            <Share2 className="h-3.5 w-3.5" /> Ulashish
          </Button>
        </div>
      </div>

      {/* Progress */}
      <div className="px-6 pb-5">
        <div className="flex items-center justify-between text-xs mb-2">
          <span className="text-muted-foreground">Keyingi: <span className="text-foreground font-medium">{next.label}</span></span>
          <span className="text-muted-foreground tabular-nums">{Math.round(progress)}%</span>
        </div>
        <div className="h-1 rounded-full bg-secondary overflow-hidden">
          <div
            className="h-full bg-primary transition-[width] duration-500"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>

      {/* Milestones list */}
      <ul className="border-t border-border divide-y divide-border">
        {MILESTONES.map(m => {
          const done = referralCount >= m.count;
          return (
            <li key={m.count} className="px-6 py-3 flex items-center gap-3">
              <span
                className={cn(
                  "h-7 w-7 rounded-lg border flex items-center justify-center text-[11px] font-semibold tabular-nums shrink-0",
                  done
                    ? "bg-primary text-primary-foreground border-primary"
                    : "bg-background text-muted-foreground border-border"
                )}
              >
                {done ? <Check className="h-3.5 w-3.5" /> : m.count}
              </span>
              <div className="flex-1 min-w-0">
                <div className={cn("text-sm font-medium truncate", done ? "text-foreground" : "text-foreground/80")}>
                  {m.label}
                </div>
                <div className="text-xs text-muted-foreground truncate">{m.reward}</div>
              </div>
              {done && (
                <span className="text-[10px] font-semibold uppercase tracking-wider text-primary">
                  Olingan
                </span>
              )}
            </li>
          );
        })}
      </ul>

      {/* Footnote */}
      <footer className="px-6 py-4 border-t border-border bg-secondary/30 rounded-b-2xl">
        <p className="text-[11px] leading-relaxed text-muted-foreground">
          Faqat haqiqiy do'stlarni taklif qiling. Soxta hisoblar aniqlansa, mukofotlar bekor qilinadi.
          Har bir referral admin tasdig'idan o'tadi.
        </p>
      </footer>
    </section>
  );
}

function StatCell({ value, label, accent }: { value: string | number; label: string; accent?: boolean }) {
  return (
    <div className="rounded-xl border border-border bg-background px-3 py-2.5">
      <div className={cn("text-lg font-semibold tracking-tight tabular-nums", accent ? "text-primary" : "text-foreground")}>
        {value}
      </div>
      <div className="text-[10px] uppercase tracking-wider text-muted-foreground font-medium mt-0.5 truncate">
        {label}
      </div>
    </div>
  );
}
