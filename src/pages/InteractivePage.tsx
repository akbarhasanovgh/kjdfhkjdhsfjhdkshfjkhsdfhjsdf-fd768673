import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { Swords, Gamepad2, ArrowLeft, ChevronRight } from "lucide-react";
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
    color: "bg-coral",
    borderColor: "border-coral",
  },
];

const InteractivePage = () => {
  const navigate = useNavigate();

  return (
    <SidebarLayout>
      <div className="min-h-screen">
        {/* Colored Header */}
        <div className="bg-yellow-brand border-b-2 border-foreground">
          <div className="p-4 sm:p-6 lg:p-10 max-w-5xl mx-auto">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
            >
              <div className="flex items-center gap-3 sm:gap-4 mb-3 sm:mb-4">
                <div className="w-11 h-11 sm:w-14 sm:h-14 bg-foreground flex items-center justify-center shrink-0">
                  <Gamepad2 className="w-5 h-5 sm:w-7 sm:h-7 text-yellow-brand" />
                </div>
              </div>
              <h1 className="text-2xl xs:text-3xl sm:text-4xl md:text-5xl font-black uppercase tracking-tight mb-2 sm:mb-3 text-foreground">
                Interaktiv
              </h1>
              <p className="text-foreground/70 max-w-xl text-sm sm:text-base lg:text-lg">
                O'yin va bellashuv orqali o'rganing
              </p>
            </motion.div>
          </div>
        </div>

        {/* Content */}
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
                  <div className={cn("h-2", item.color)} />
                  <CardContent className="p-6 sm:p-8">
                    <div className={cn(
                      "w-14 h-14 sm:w-16 sm:h-16 flex items-center justify-center mb-4 sm:mb-6",
                      item.color
                    )}>
                      <item.icon className="h-7 w-7 sm:h-8 sm:w-8 text-white" />
                    </div>
                    <h3 className="text-lg sm:text-xl font-black uppercase tracking-tight mb-2 group-hover:text-coral transition-colors">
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
        </div>
      </div>
    </SidebarLayout>
  );
};

export default InteractivePage;
