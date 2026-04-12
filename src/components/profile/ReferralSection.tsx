import { useState } from "react";
import { useReferrals } from "@/hooks/useReferrals";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { toast } from "sonner";

import { cn } from "@/lib/utils";
import { Check, Copy, Crown, Gift, GridFour, Lightning, ShareNetwork, Sparkle, Trophy, Users, Warning } from "@phosphor-icons/react";

const MILESTONES = [
  { count: 5, label: "5 do'st", icon: "🎨", description: "\"Referralist\" maxsus avatar" },
  { count: 10, label: "10 do'st", icon: "🏅", description: "Referral Bronze badge" },
  { count: 50, label: "50 do'st", icon: "🏆", description: "Champion avatar + Gold badge" },
  { count: 100, label: "100 do'st", icon: "👑", description: "1 oylik Premium + Platinum badge" },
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
    <div className="border-2 border-foreground bg-card hover:shadow-brutal transition-all duration-300">
      <div className="h-2 bg-coral" />
      <div className="p-5 sm:p-6">
        <h3 className="font-black text-sm uppercase tracking-tight mb-4 flex items-center gap-2">
          <div className="w-7 h-7 bg-coral border border-foreground flex items-center justify-center">
            <Users className="h-3.5 w-3.5 text-white" />
          </div>
          Do'stlarni taklif qiling
        </h3>

        {/* Per-referral reward hint */}
        <div className="flex items-center gap-3 p-3 mb-4 bg-coral/10 border-2 border-coral/30 rounded-none">
          <Gift className="h-5 w-5 text-coral shrink-0" />
          <div className="text-xs leading-relaxed">
            <span className="font-black text-foreground">Har bir taklif uchun:</span>{" "}
            <span className="inline-flex items-center gap-1 font-bold text-coral">
              <Lightning className="h-3 w-3" /> +1 AI so'rov
            </span>
            {" va "}
            <span className="inline-flex items-center gap-1 font-bold text-blue-brand">
              <GridFour className="h-3 w-3" /> +1 doska limiti
            </span>
          </div>
        </div>

        {/* Referral Link */}
        <div className="border-2 border-foreground bg-secondary/50 p-3 mb-4">
          <span className="text-[10px] font-black uppercase text-muted-foreground tracking-wider block mb-1.5">
            Sizning havola kodingiz
          </span>
          <div className="flex items-center gap-2">
            <code className="flex-1 text-sm font-mono font-bold truncate">{referralCode || "..."}</code>
            <Button size="sm" variant="outline" onClick={copyLink} className="h-8 px-3 border-2 border-foreground font-bold text-xs shrink-0">
              {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
            </Button>
            <Button size="sm" onClick={shareLink} className="h-8 px-3 bg-coral text-white border-2 border-foreground font-bold text-xs shrink-0">
              <ShareNetwork className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-3 gap-2 mb-4">
          <div className="border-2 border-foreground p-2.5 text-center">
            <span className="text-2xl font-black">{referralCount}</span>
            <span className="text-[10px] font-bold uppercase text-muted-foreground block">Tasdiqlangan</span>
          </div>
          <div className="border-2 border-foreground p-2.5 text-center">
            <span className="text-2xl font-black text-coral">+{rewards.aiBonus}</span>
            <span className="text-[10px] font-bold uppercase text-muted-foreground block">AI so'rov</span>
          </div>
          <div className="border-2 border-foreground p-2.5 text-center">
            <span className="text-2xl font-black text-blue-brand">+{rewards.boardBonus}</span>
            <span className="text-[10px] font-bold uppercase text-muted-foreground block">Doska</span>
          </div>
        </div>

        <p className="text-[10px] text-muted-foreground mb-4 italic">
          * Har bir referral admin tomonidan tekshirilgandan keyin tasdiqlanadi. Faqat tasdiqlangan referrallar mukofot beradi.
        </p>

        {/* Progress to next milestone */}
        <div className="mb-4">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-xs font-bold uppercase text-muted-foreground">
              Keyingi maqsad: {nextMilestone.icon} {nextMilestone.label}
            </span>
            <span className="text-xs font-black">{referralCount}/{nextMilestone.count}</span>
          </div>
          <Progress value={progressToNext} className="h-2.5" />
        </div>

        {/* Milestones */}
        <div className="space-y-2 mb-4">
          {MILESTONES.map(m => {
            const achieved = referralCount >= m.count;
            return (
              <div key={m.count} className={cn(
                "flex items-center gap-3 p-2.5 border-2 transition-all",
                achieved ? "border-coral bg-coral/5" : "border-border"
              )}>
                <span className="text-lg">{m.icon}</span>
                <div className="flex-1 min-w-0">
                  <span className="text-xs font-black uppercase block">{m.label}</span>
                  <span className="text-[10px] text-muted-foreground">{m.description}</span>
                </div>
                {achieved && (
                  <Badge className="bg-coral text-white text-[10px] font-bold border-0">
                    <Check className="h-2.5 w-2.5 mr-0.5" /> Olingan
                  </Badge>
                )}
              </div>
            );
          })}
        </div>

        {/* Disclaimer */}
        <div className="flex items-start gap-2 p-3 bg-yellow-brand/10 border-2 border-yellow-brand/30">
          <Warning className="h-4 w-4 text-yellow-brand shrink-0 mt-0.5" />
          <p className="text-[10px] text-muted-foreground leading-relaxed">
            <strong className="text-foreground">Ogohlantirish:</strong> Faqat haqiqiy foydalanuvchilarni taklif qiling. 
            Bot yoki soxta akkauntlar aniqlansa, barcha mukofotlaringiz bekor qilinadi va hisobingiz cheklanishi mumkin.
          </p>
        </div>
      </div>
    </div>
  );
}
