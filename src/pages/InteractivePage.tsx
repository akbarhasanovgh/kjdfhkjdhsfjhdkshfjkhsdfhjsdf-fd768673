import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { Swords, Gamepad2, ChevronRight, Users, Zap, Trophy } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { SidebarLayout } from "@/components/SidebarLayout";

const activities = [
  {
    title: "SAT Bellashuv",
    description: "1v1 yoki yakka mashq — SAT bilimingizni sinab ko'ring",
    icon: Swords,
    to: "/interactive/battle",
  },
];

const InteractivePage = () => {
  const navigate = useNavigate();

  return (
    <SidebarLayout>
      <div className="min-h-screen">
        {/* Minimal header */}
        <div className="border-b border-border bg-background">
          <div className="p-4 sm:px-6 lg:px-10 max-w-5xl mx-auto py-5 sm:py-6">
            <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight">Interaktiv</h1>
            <p className="text-muted-foreground text-sm mt-1">O'yin va bellashuv orqali o'rganing</p>
          </div>
        </div>

        {/* Content — enriched to avoid emptiness */}
        <div className="p-4 sm:p-6 lg:p-10 max-w-5xl mx-auto">
          <div className="grid sm:grid-cols-2 gap-4 sm:gap-6">
            {activities.map((item, i) => (
              <motion.div
                key={item.to}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.1 }}
                whileHover={{ y: -6 }}
              >
                <Card
                  className={cn(
                    "cursor-pointer overflow-hidden group hover:shadow-brutal transition-all duration-300",
                    "border-2 border-foreground"
                  )}
                  onClick={() => navigate(item.to)}
                >
                  <CardContent className="p-6 sm:p-8">
                    <div className="w-14 h-14 sm:w-16 sm:h-16 flex items-center justify-center mb-4 sm:mb-6 bg-accent">
                      <item.icon className="h-7 w-7 sm:h-8 sm:w-8 text-accent-foreground" />
                    </div>
                    <h3 className="text-lg sm:text-xl font-black uppercase tracking-tight mb-2 group-hover:text-accent transition-colors">
                      {item.title}
                    </h3>
                    <p className="text-sm text-muted-foreground mb-4">
                      {item.description}
                    </p>
                    <div className="flex items-center text-sm font-bold uppercase tracking-wide text-muted-foreground group-hover:text-foreground transition-colors">
                      Boshlash
                      <ChevronRight className="h-4 w-4 ml-1 group-hover:translate-x-1 transition-transform" />
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>

          {/* How it works — fills the empty space */}
          <div className="mt-8 sm:mt-12">
            <h2 className="text-lg font-bold uppercase tracking-tight mb-4">Qanday ishlaydi</h2>
            <div className="grid sm:grid-cols-3 gap-4">
              {[
                { icon: Users, title: "Raqib toping", desc: "Do'stingizni taklif qiling yoki yakka mashq qiling" },
                { icon: Zap, title: "Savollarni yeching", desc: "Vaqt chegarasi bilan SAT savollariga javob bering" },
                { icon: Trophy, title: "G'olib bo'ling", desc: "Ballarni yig'ing va reytingni ko'taring" },
              ].map((step, i) => (
                <motion.div
                  key={step.title}
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.2 + i * 0.1 }}
                  className="flex items-start gap-3 p-4 bg-secondary border-2 border-foreground/10"
                >
                  <div className="w-10 h-10 bg-foreground/5 flex items-center justify-center shrink-0">
                    <step.icon className="h-5 w-5 text-muted-foreground" />
                  </div>
                  <div>
                    <p className="font-bold text-sm uppercase tracking-tight">{step.title}</p>
                    <p className="text-xs text-muted-foreground mt-1">{step.desc}</p>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </SidebarLayout>
  );
};

export default InteractivePage;
