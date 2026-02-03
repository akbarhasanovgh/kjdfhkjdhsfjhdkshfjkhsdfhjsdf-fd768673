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
    <div className={cn("flex items-center justify-center gap-2", className)}>
      <div className={cn("animate-pulse text-foreground", sizeClasses[size])}>
        <GraduationCap className="w-full h-full" />
      </div>
      {text && <span className="text-sm text-muted-foreground">{text}</span>}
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
        {/* Main logo container */}
        <div className={cn(
          "relative w-16 h-16 rounded-2xl",
          "bg-foreground",
          "flex items-center justify-center",
          "shadow-2xl shadow-foreground/20"
        )}>
          <motion.div
            animate={{ 
              scale: [1, 1.1, 1],
            }}
            transition={{ 
              duration: 1.5, 
              repeat: Infinity,
              ease: "easeInOut"
            }}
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
          className="mt-6 text-muted-foreground text-sm"
        >
          {text}
        </motion.p>
      )}
    </div>
  );
}

// Logo loader for page transitions - centered and elegant
export function LogoLoader() {
  return (
    <div className="flex-1 flex items-center justify-center min-h-[60vh]">
      <motion.div 
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.3 }}
        className="relative flex flex-col items-center"
      >
        {/* Subtle pulse ring */}
        <motion.div 
          className="absolute inset-0 flex items-center justify-center"
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: [0, 0.3, 0], scale: [0.8, 1.3, 1.3] }}
          transition={{ duration: 2, repeat: Infinity, ease: "easeOut" }}
        >
          <div className="w-20 h-20 rounded-2xl bg-foreground/10" />
        </motion.div>
        
        {/* Logo container */}
        <div className={cn(
          "relative w-14 h-14 rounded-2xl",
          "bg-foreground",
          "flex items-center justify-center",
          "shadow-xl shadow-foreground/15"
        )}>
          <motion.div
            animate={{ 
              scale: [1, 1.08, 1],
            }}
            transition={{ 
              duration: 1.5, 
              repeat: Infinity,
              ease: "easeInOut"
            }}
          >
            <GraduationCap className="w-7 h-7 text-background" />
          </motion.div>
        </div>
        
        {/* Brand text */}
        <motion.div 
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="mt-5 flex flex-col items-center"
        >
          <span className="text-base font-semibold text-foreground">
            EduPath
          </span>
          <span className="text-xs text-muted-foreground mt-0.5">
            Loading...
          </span>
        </motion.div>
      </motion.div>
    </div>
  );
}