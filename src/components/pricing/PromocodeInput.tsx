import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Ticket, Loader2, Check, Sparkles } from "lucide-react";
import { useActivatePromocode } from "@/hooks/usePromocodes";
import { useAuth } from "@/lib/auth";
import { cn } from "@/lib/utils";
import { motion, AnimatePresence } from "framer-motion";

export function PromocodeInput() {
  const [code, setCode] = useState("");
  const [showSuccess, setShowSuccess] = useState(false);
  const [activatedTier, setActivatedTier] = useState<string | null>(null);
  const { user } = useAuth();
  const activatePromocode = useActivatePromocode();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!code.trim()) return;
    
    const result = await activatePromocode.mutateAsync(code);
    if (result.success) {
      setShowSuccess(true);
      if (result.type === 'discount') {
        setActivatedTier(`${result.discount_percent}% chegirma`);
      } else {
        setActivatedTier(result.tier || null);
      }
      setCode("");
      setTimeout(() => {
        setShowSuccess(false);
        setActivatedTier(null);
      }, 5000);
    }
  };

  if (!user) {
    return (
      <Card className="border-2 border-dashed border-muted-foreground/30 bg-muted/20">
        <CardContent className="py-6 px-6 text-center">
          <Ticket className="h-8 w-8 mx-auto mb-3 text-muted-foreground" />
          <p className="text-sm text-muted-foreground font-medium">
            Promokod ishlatish uchun tizimga kiring
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.3 }}
    >
      <Card className="border-2 border-foreground hover:shadow-brutal transition-all duration-300">
        <div className="h-3 bg-blue-brand" />
        <CardContent className="py-8 px-6">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-12 h-12 bg-foreground border-2 border-foreground flex items-center justify-center">
              <Ticket className="h-6 w-6 text-blue-brand" />
            </div>
            <div>
              <h3 className="text-lg font-black uppercase tracking-tight">Promokodingiz bormi?</h3>
              <p className="text-sm text-muted-foreground font-medium"></p>
            </div>
          </div>

          <AnimatePresence mode="wait">
            {showSuccess ? (
              <motion.div
                key="success"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="p-6 bg-green-brand/10 border-2 border-green-brand rounded-none text-center"
              >
                <div className="w-16 h-16 bg-green-brand border-2 border-foreground flex items-center justify-center mx-auto mb-4">
                  <Check className="h-8 w-8 text-white" />
                </div>
                <p className="font-bold text-lg uppercase mb-2">
                  {activatedTier} faollashtirildi!
                </p>
                <p className="text-sm text-muted-foreground">
                  Promokod muvaffaqiyatli qo'llanildi
                </p>
              </motion.div>
            ) : (
              <motion.form
                key="form"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onSubmit={handleSubmit}
                className="flex flex-col sm:flex-row gap-3"
              >
                <Input
                  placeholder="KIRITING..."
                  value={code}
                  onChange={(e) => setCode(e.target.value.toUpperCase())}
                  className="flex-1 font-mono text-lg tracking-widest uppercase border-2 border-foreground"
                  maxLength={20}
                  disabled={activatePromocode.isPending}
                />
                <Button
                  type="submit"
                  disabled={!code.trim() || activatePromocode.isPending}
                  className={cn(
                    "font-bold uppercase tracking-wide border-2 border-foreground",
                    "bg-blue-brand text-white hover:bg-blue-brand/90",
                    "shadow-brutal-sm hover:shadow-brutal"
                  )}
                >
                  {activatePromocode.isPending ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <>
                      <Sparkles className="h-4 w-4 mr-2" />
                      Faollashtirish
                    </>
                  )}
                </Button>
              </motion.form>
            )}
          </AnimatePresence>
        </CardContent>
      </Card>
    </motion.div>
  );
}
