import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { Gamepad2, Sparkles, Brain, Layers, Type, Timer, Target, Disc3, Flag, Grid3x3, Crown, Swords } from "lucide-react";
import { SidebarLayout } from "@/components/SidebarLayout";
import { Card } from "@/components/ui/card";
import { useSEO } from "@/hooks/useSEO";
import { cn } from "@/lib/utils";

type Game = {
  slug: string;
  title: string;
  description: string;
  icon: React.ElementType;
  available: boolean;
};

const GAMES: Game[] = [
  {
    slug: "memory-match",
    title: "So'z Juftliklari",
    description: "Inglizcha va o'zbekcha so'zlarni juftlab toping. Xotirangizni mashq qiling.",
    icon: Layers,
    available: true,
  },
  {
    slug: "fortune-wheel",
    title: "Omad G'ildiragi",
    description: "Tasodifiy tanlov uchun aylanuvchi g'ildirak. Ismlar yoki variantlarni kiriting.",
    icon: Disc3,
    available: true,
  },
  {
    slug: "flags",
    title: "Bayroqlarni Top",
    description: "Davlatlar bayroqlarini taning. Vaqtga qarshi qiziqarli geografiya o'yini.",
    icon: Flag,
    available: true,
  },
  {
    slug: "crossword",
    title: "Krossword Yaratish",
    description: "AI yordamida mavzu bo'yicha krossword yarating va PDF qilib yuklab oling.",
    icon: Grid3x3,
    available: true,
  },
  {
    slug: "sat-battle",
    title: "SAT Battle 1v1",
    description: "Do'st bilan kod orqali yoki tasodifiy raqib bilan SAT savollarida musobaqalashing.",
    icon: Swords,
    available: true,
  },
  {
    slug: "chess",
    title: "Shaxmat",
    description: "Online o'ynang, AI ga qarshi sinang, vazifalar va o'rgatish rejimlari.",
    icon: Crown,
    available: true,
  },
  {
    slug: "word-rain",
    title: "So'z Yomg'iri",
    description: "Tushayotgan so'zlarni tarjima bilan moslang. Tezligingizni sinab ko'ring.",
    icon: Timer,
    available: false,
  },
  {
    slug: "scramble",
    title: "Harf Aralash",
    description: "Aralashtirilgan harflardan to'g'ri so'zni yig'ing.",
    icon: Type,
    available: false,
  },
  {
    slug: "quick-quiz",
    title: "Tez Quiz",
    description: "60 soniyada qancha to'g'ri javob bera olasiz?",
    icon: Target,
    available: false,
  },
  {
    slug: "brain-stretch",
    title: "Aqliy Mashq",
    description: "Mantiq va xotira boshqotirmalari to'plami.",
    icon: Brain,
    available: false,
  },
];

export default function GamesHubPage() {
  useSEO({
    title: "O'yinlar — EduPath",
    description:
      "O'rganish o'yinlari: so'z juftliklari, harf aralash, tez quiz va boshqalar. O'ynab o'rganing.",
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
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-foreground/[0.04] border border-border/50 mb-4">
            <Gamepad2 className="h-3.5 w-3.5 text-primary" />
            <span className="text-[11.5px] font-semibold tracking-wide uppercase text-muted-foreground">
              O'yinlar markazi
            </span>
          </div>
          <h1 className="text-display text-foreground">
            O'ynab{" "}
            <span className="bg-gradient-to-r from-primary to-violet-500 bg-clip-text text-transparent">
              o'rganing
            </span>
          </h1>
          <p className="mt-3 text-[15px] text-muted-foreground max-w-2xl leading-relaxed">
            Qiziqarli o'yinlar orqali so'z boyligingizni va aqliy chaqqonligingizni oshiring.
          </p>
        </motion.div>

        {/* Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 sm:gap-5">
          {GAMES.map((game, idx) => {
            const Icon = game.icon;
            const inner = (
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: 0.4,
                  delay: idx * 0.05,
                  ease: [0.22, 1, 0.36, 1],
                }}
                className={cn("h-full", !game.available && "opacity-60")}
              >
                <Card
                  interactive={game.available}
                  className={cn(
                    "h-full p-5 sm:p-6 group",
                    !game.available && "cursor-not-allowed",
                  )}
                >
                  <div className="flex items-start justify-between mb-5">
                    <div className="w-11 h-11 rounded-xl flex items-center justify-center bg-secondary border border-border transition-colors group-hover:bg-primary/10">
                      <Icon
                        className="h-5 w-5 text-muted-foreground transition-colors group-hover:text-primary"
                        strokeWidth={2}
                      />
                    </div>
                    {!game.available ? (
                      <span className="text-[10.5px] font-semibold tracking-wide uppercase text-muted-foreground bg-secondary px-2 py-1 rounded-full border border-border">
                        Tez kunda
                      </span>
                    ) : (
                      <Sparkles className="h-4 w-4 text-primary opacity-0 group-hover:opacity-100 transition-opacity" />
                    )}
                  </div>

                  <h3 className="text-[17px] font-semibold tracking-[-0.02em] text-foreground mb-1.5">
                    {game.title}
                  </h3>
                  <p className="text-[13.5px] text-muted-foreground leading-relaxed">
                    {game.description}
                  </p>
                </Card>
              </motion.div>
            );

            return game.available ? (
              <Link key={game.slug} to={`/games/${game.slug}`}>
                {inner}
              </Link>
            ) : (
              <div key={game.slug}>{inner}</div>
            );
          })}
        </div>
      </div>
    </SidebarLayout>
  );
}
