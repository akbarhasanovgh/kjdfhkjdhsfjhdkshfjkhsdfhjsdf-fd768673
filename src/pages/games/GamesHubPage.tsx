import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { Sparkles, Layers, Disc3, Flag, Grid3x3, Crown, Swords } from "lucide-react";
import { SidebarLayout } from "@/components/SidebarLayout";
import { Card } from "@/components/ui/card";
import { useSEO } from "@/hooks/useSEO";
import { cn } from "@/lib/utils";

type Tone = "blue" | "amber";

type Game = {
  slug: string;
  title: string;
  description: string;
  icon: React.ElementType;
  tone: Tone;
};

// Only academic blue + academic yellow — alternated for rhythm.
const GAMES: Game[] = [
  {
    slug: "memory-match",
    title: "So'z Juftliklari",
    description: "Inglizcha va o'zbekcha so'zlarni juftlab toping. Xotirangizni mashq qiling.",
    icon: Layers,
    tone: "blue",
  },
  {
    slug: "fortune-wheel",
    title: "Omad G'ildiragi",
    description: "Tasodifiy tanlov uchun aylanuvchi g'ildirak. Ismlar yoki variantlarni kiriting.",
    icon: Disc3,
    tone: "amber",
  },
  {
    slug: "flags",
    title: "Bayroqlarni Top",
    description: "Davlatlar bayroqlarini taning. Vaqtga qarshi qiziqarli geografiya o'yini.",
    icon: Flag,
    tone: "blue",
  },
  {
    slug: "crossword",
    title: "Krossword Yaratish",
    description: "AI yordamida mavzu bo'yicha krossword yarating va PDF qilib yuklab oling.",
    icon: Grid3x3,
    tone: "amber",
  },
  {
    slug: "sat-battle",
    title: "SAT Battle 1v1",
    description: "Do'st bilan kod orqali yoki tasodifiy raqib bilan SAT savollarida musobaqalashing.",
    icon: Swords,
    tone: "blue",
  },
  {
    slug: "chess",
    title: "Shaxmat",
    description: "Online o'ynang, AI ga qarshi sinang, vazifalar va o'rgatish rejimlari.",
    icon: Crown,
    tone: "amber",
  },
];

const TONE_CLS: Record<Tone, { idle: string; hover: string; spark: string }> = {
  blue: {
    idle: "bg-primary/10 text-primary",
    hover: "group-hover:bg-primary/15",
    spark: "text-primary",
  },
  amber: {
    idle: "bg-amber-500/10 text-amber-600 dark:text-amber-400",
    hover: "group-hover:bg-amber-500/15",
    spark: "text-amber-500",
  },
};

export default function GamesHubPage() {
  useSEO({
    title: "O'yinlar — EduPath",
    description:
      "O'rganish o'yinlari: so'z juftliklari, bayroqlar, krossword, SAT battle va boshqalar.",
  });

  return (
    <SidebarLayout>
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
          className="mb-10"
        >
          <h1 className="text-display text-foreground">
            O'ynab <span className="text-primary">o'rganing</span>
          </h1>
          <p className="mt-3 text-[15px] text-muted-foreground max-w-2xl leading-relaxed">
            Qiziqarli o'yinlar orqali so'z boyligingizni va aqliy chaqqonligingizni oshiring.
          </p>
        </motion.div>

        {/* Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 sm:gap-5">
          {GAMES.map((game, idx) => {
            const Icon = game.icon;
            const tone = TONE_CLS[game.tone];
            return (
              <Link key={game.slug} to={`/games/${game.slug}`}>
                <motion.div
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    duration: 0.4,
                    delay: idx * 0.05,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                  className="h-full"
                >
                  <Card interactive className="h-full p-5 sm:p-6 group">
                    <div className="flex items-start justify-between mb-5">
                      <div
                        className={cn(
                          "w-11 h-11 rounded-xl flex items-center justify-center transition-colors",
                          tone.idle,
                          tone.hover,
                        )}
                      >
                        <Icon className="h-5 w-5" strokeWidth={2} />
                      </div>
                      <Sparkles
                        className={cn(
                          "h-4 w-4 opacity-0 group-hover:opacity-100 transition-opacity",
                          tone.spark,
                        )}
                      />
                    </div>

                    <h3 className="text-[17px] font-semibold tracking-[-0.02em] text-foreground mb-1.5">
                      {game.title}
                    </h3>
                    <p className="text-[13.5px] text-muted-foreground leading-relaxed">
                      {game.description}
                    </p>
                  </Card>
                </motion.div>
              </Link>
            );
          })}
        </div>
      </div>
    </SidebarLayout>
  );
}
