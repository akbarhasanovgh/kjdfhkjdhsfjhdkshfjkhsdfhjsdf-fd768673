import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { Gamepad2, Sparkles, Brain, Layers, Type, Timer, Target, Disc3, Flag, Grid3x3, Crown, Swords } from "lucide-react";
import { SidebarLayout } from "@/components/SidebarLayout";
import { useSEO } from "@/hooks/useSEO";
import { cn } from "@/lib/utils";

type Game = {
  slug: string;
  title: string;
  description: string;
  icon: React.ElementType;
  tone: string; // tailwind gradient classes
  available: boolean;
};

const GAMES: Game[] = [
  {
    slug: "memory-match",
    title: "So'z Juftliklari",
    description: "Inglizcha va o'zbekcha so'zlarni juftlab toping. Xotirangizni mashq qiling.",
    icon: Layers,
    tone: "from-violet-500/15 via-fuchsia-500/10 to-pink-500/15",
    available: true,
  },
  {
    slug: "fortune-wheel",
    title: "Omad G'ildiragi",
    description: "Tasodifiy tanlov uchun aylanuvchi g'ildirak. Ismlar yoki variantlarni kiriting.",
    icon: Disc3,
    tone: "from-rose-500/15 via-orange-500/10 to-amber-500/15",
    available: true,
  },
  {
    slug: "flags",
    title: "Bayroqlarni Top",
    description: "Davlatlar bayroqlarini taning. Vaqtga qarshi qiziqarli geografiya o'yini.",
    icon: Flag,
    tone: "from-blue-500/15 via-sky-500/10 to-emerald-500/15",
    available: true,
  },
  {
    slug: "crossword",
    title: "Krossword Yaratish",
    description: "AI yordamida mavzu bo'yicha krossword yarating va PDF qilib yuklab oling.",
    icon: Grid3x3,
    tone: "from-blue-500/15 via-indigo-500/10 to-violet-500/15",
    available: true,
  },
  {
    slug: "sat-battle",
    title: "SAT Battle 1v1",
    description: "Do'st bilan kod orqali yoki tasodifiy raqib bilan SAT savollarida musobaqalashing.",
    icon: Swords,
    tone: "from-primary/20 via-violet-500/10 to-fuchsia-500/15",
    available: true,
  },
  {
    slug: "chess",
    title: "Shaxmat",
    description: "Online o'ynang, AI ga qarshi sinang, vazifalar va o'rgatish rejimlari.",
    icon: Crown,
    tone: "from-amber-500/15 via-yellow-500/10 to-orange-500/15",
    available: true,
  },
  {
    slug: "word-rain",
    title: "So'z Yomg'iri",
    description: "Tushayotgan so'zlarni tarjima bilan moslang. Tezligingizni sinab ko'ring.",
    icon: Timer,
    tone: "from-sky-500/15 via-cyan-500/10 to-emerald-500/15",
    available: false,
  },
  {
    slug: "scramble",
    title: "Harf Aralash",
    description: "Aralashtirilgan harflardan to'g'ri so'zni yig'ing.",
    icon: Type,
    tone: "from-amber-500/15 via-orange-500/10 to-rose-500/15",
    available: false,
  },
  {
    slug: "quick-quiz",
    title: "Tez Quiz",
    description: "60 soniyada qancha to'g'ri javob bera olasiz?",
    icon: Target,
    tone: "from-emerald-500/15 via-teal-500/10 to-cyan-500/15",
    available: false,
  },
  {
    slug: "brain-stretch",
    title: "Aqliy Mashq",
    description: "Mantiq va xotira boshqotirmalari to'plami.",
    icon: Brain,
    tone: "from-indigo-500/15 via-violet-500/10 to-purple-500/15",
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
          <h1 className="text-4xl sm:text-5xl font-semibold tracking-[-0.04em] text-foreground">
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
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
          {GAMES.map((game, idx) => {
            const Icon = game.icon;
            const inner = (
              <motion.div
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: 0.45,
                  delay: idx * 0.06,
                  ease: [0.22, 1, 0.36, 1],
                }}
                whileHover={game.available ? { y: -4 } : undefined}
                className={cn(
                  "group relative overflow-hidden rounded-3xl p-5 sm:p-6",
                  "bg-card/60 backdrop-blur-xl border border-border/60",
                  "transition-all duration-300",
                  game.available
                    ? "hover:border-border hover:shadow-[0_8px_30px_-12px_hsl(var(--foreground)/0.18)] cursor-pointer"
                    : "opacity-60 cursor-not-allowed"
                )}
              >
                {/* Ambient gradient wash */}
                <div
                  className={cn(
                    "absolute inset-0 bg-gradient-to-br opacity-60 pointer-events-none",
                    game.tone
                  )}
                />
                <div className="relative">
                  <div className="flex items-start justify-between mb-5">
                    <div
                      className={cn(
                        "w-12 h-12 rounded-2xl flex items-center justify-center",
                        "bg-background/70 backdrop-blur-sm border border-border/40",
                        "transition-transform duration-300 group-hover:scale-110"
                      )}
                    >
                      <Icon className="h-5 w-5 text-foreground" strokeWidth={2.2} />
                    </div>
                    {!game.available && (
                      <span className="text-[10.5px] font-semibold tracking-wide uppercase text-muted-foreground bg-background/70 px-2 py-1 rounded-full border border-border/40">
                        Tez kunda
                      </span>
                    )}
                    {game.available && (
                      <Sparkles className="h-4 w-4 text-primary opacity-70 group-hover:opacity-100 transition-opacity" />
                    )}
                  </div>

                  <h3 className="text-[19px] font-semibold tracking-[-0.02em] text-foreground mb-1.5">
                    {game.title}
                  </h3>
                  <p className="text-[13.5px] text-muted-foreground leading-relaxed">
                    {game.description}
                  </p>
                </div>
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
