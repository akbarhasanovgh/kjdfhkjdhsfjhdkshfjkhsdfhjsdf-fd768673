import { cn } from "@/lib/utils";
import { GraduationCap } from "lucide-react";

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
      <div className={cn("animate-pulse text-accent", sizeClasses[size])}>
        <GraduationCap className="w-full h-full" />
      </div>
      {text && <span className="text-sm text-muted-foreground">{text}</span>}
    </div>
  );
}

export function FullPageLoader({ text }: { text?: string }) {
  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-background">
      <div className="relative">
        {/* Pulsing ring */}
        <div className="absolute inset-0 animate-ping opacity-20">
          <div className="w-20 h-20 rounded-2xl bg-accent" />
        </div>
        
        {/* Main logo container */}
        <div className={cn(
          "relative w-20 h-20 rounded-2xl",
          "bg-gradient-to-br from-accent to-accent/80",
          "flex items-center justify-center",
          "shadow-xl shadow-accent/30",
          "animate-pulse"
        )}>
          <GraduationCap className="w-10 h-10 text-accent-foreground animate-bounce" />
        </div>
      </div>
      
      {text && (
        <p className="mt-6 text-muted-foreground text-sm animate-pulse">
          {text}
        </p>
      )}
    </div>
  );
}

// Logo loader for page transitions - centered and elegant
export function LogoLoader() {
  return (
    <div className="flex-1 flex items-center justify-center min-h-[60vh]">
      <div className="relative flex flex-col items-center">
        {/* Pulsing outer ring */}
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="w-24 h-24 rounded-2xl bg-accent/10 animate-ping" />
        </div>
        
        {/* Logo container with gradient */}
        <div className={cn(
          "relative w-16 h-16 rounded-2xl",
          "bg-gradient-to-br from-accent to-accent/80",
          "flex items-center justify-center",
          "shadow-lg shadow-accent/25",
          "animate-pulse"
        )}>
          <GraduationCap className={cn(
            "w-8 h-8 text-accent-foreground",
            "animate-[bounce_1s_ease-in-out_infinite]"
          )} />
        </div>
        
        {/* Brand text */}
        <div className="mt-4 flex flex-col items-center">
          <span className="text-lg font-bold text-foreground animate-pulse">
            EduPath
          </span>
          <span className="text-xs text-muted-foreground mt-0.5">
            Loading...
          </span>
        </div>
      </div>
    </div>
  );
}
