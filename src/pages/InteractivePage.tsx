import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { Swords, Gamepad2, ArrowLeft } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const activities = [
  {
    title: "SAT Bellashuv",
    description: "1v1 yoki yakka mashq — SAT bilimingizni sinab ko'ring",
    icon: Swords,
    to: "/interactive/battle",
    color: "bg-coral/10 text-coral",
  },
];

const InteractivePage = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-[80vh] pb-8">
      <div className="container mx-auto px-4 py-6 max-w-4xl">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => navigate(-1)}
          className="mb-4"
        >
          <ArrowLeft className="w-4 h-4 mr-1" />
          Orqaga
        </Button>

        <div className="text-center space-y-3 mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-yellow-brand/10">
            <Gamepad2 className="w-8 h-8 text-yellow-brand" />
          </div>
          <h1 className="text-2xl sm:text-3xl font-black uppercase tracking-tight">Interaktiv</h1>
          <p className="text-muted-foreground text-sm sm:text-base max-w-md mx-auto">
            O'yin va bellashuv orqali o'rganing
          </p>
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          {activities.map((item, i) => (
            <motion.div
              key={item.to}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.1 }}
            >
              <Card
                className="cursor-pointer border-2 border-foreground/10 hover:border-foreground/30 transition-colors"
                onClick={() => navigate(item.to)}
              >
                <CardContent className="p-6">
                  <div className="flex items-start gap-4">
                    <div className={cn("w-12 h-12 rounded-xl flex items-center justify-center shrink-0", item.color)}>
                      <item.icon className="w-6 h-6" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className="font-bold text-lg">{item.title}</h3>
                      <p className="text-sm text-muted-foreground mt-1">{item.description}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default InteractivePage;
