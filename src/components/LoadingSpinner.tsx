import { cn } from "@/lib/utils";
import { GraduationCap } from "lucide-react";
import { motion } from "framer-motion";

interface LoadingSpinnerProps {
  size?: "sm" | "md" | "lg";
  className?: string;
  text?: string;
}

const sizeClasses = {
  sm: "h-4 w-4",
  md: "h-6 w-6",
  lg: "h-8 w-8",
};

export function LoadingSpinner({ size = "md", className, text }: LoadingSpinnerProps) {
  return (
    <div className={cn("flex items-center justify-center gap-3", className)}>
      <div className="w-6 h-6 border-2 border-foreground/20 border-t-foreground animate-spin" />
      {text && <span className="text-sm text-muted-foreground font-bold uppercase tracking-wide">{text}</span>}
    </div>
  );
}

export function FullPageLoader({ text }: { text?: string }) {
  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-background">
      <motion.div 
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.3 }}
        className="relative"
      >
        <div className="w-16 h-16 bg-foreground flex items-center justify-center">
          <motion.div
            animate={{ scale: [1, 1.1, 1] }}
            transition={{ duration: 1.5, repeat: Infinity, ease: "easeInOut" }}
          >
            <GraduationCap className="w-8 h-8 text-background" />
          </motion.div>
        </div>
      </motion.div>
      
      {text && (
        <motion.p 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.2 }}
          className="mt-6 text-muted-foreground text-sm font-bold uppercase tracking-wide"
        >
          {text}
        </motion.p>
      )}
    </div>
  );
}

export function LogoLoader() {
  return (
    <div className="flex-1 flex items-center justify-center min-h-[60vh]">
      <motion.div 
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.3 }}
        className="flex flex-col items-center"
      >
        <div className="relative">
          <div className="w-16 h-16 border-4 border-foreground/10 border-t-foreground animate-spin absolute inset-0" />
          <div className="w-16 h-16 bg-foreground flex items-center justify-center">
            <GraduationCap className="w-8 h-8 text-background" />
          </div>
        </div>
        
        <motion.div 
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="mt-6 flex flex-col items-center"
        >
          <span className="text-sm font-black uppercase tracking-widest text-muted-foreground">
            Loading...
          </span>
        </motion.div>
      </motion.div>
    </div>
  );
}
