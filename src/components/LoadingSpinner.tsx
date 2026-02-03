import { cn } from "@/lib/utils";
import { motion } from "framer-motion";

interface LoadingSpinnerProps {
  size?: "sm" | "md" | "lg";
  className?: string;
  text?: string;
}

export function LoadingSpinner({ size = "md", className }: LoadingSpinnerProps) {
  const sizeMap = {
    sm: { container: "w-6 h-6", shapes: "w-2 h-2" },
    md: { container: "w-10 h-10", shapes: "w-3 h-3" },
    lg: { container: "w-14 h-14", shapes: "w-4 h-4" },
  };

  const s = sizeMap[size];

  return (
    <div className={cn("flex items-center justify-center", className)}>
      <div className={cn("relative", s.container)}>
        {/* Rotating squares */}
        <motion.div
          className={cn("absolute top-0 left-0 bg-coral", s.shapes)}
          animate={{ rotate: 360 }}
          transition={{ duration: 1.2, repeat: Infinity, ease: "linear" }}
        />
        <motion.div
          className={cn("absolute top-0 right-0 bg-blue-brand", s.shapes)}
          animate={{ rotate: -360 }}
          transition={{ duration: 1.2, repeat: Infinity, ease: "linear", delay: 0.1 }}
        />
        <motion.div
          className={cn("absolute bottom-0 left-0 bg-yellow-brand", s.shapes)}
          animate={{ rotate: -360 }}
          transition={{ duration: 1.2, repeat: Infinity, ease: "linear", delay: 0.2 }}
        />
        <motion.div
          className={cn("absolute bottom-0 right-0 bg-foreground", s.shapes)}
          animate={{ rotate: 360 }}
          transition={{ duration: 1.2, repeat: Infinity, ease: "linear", delay: 0.3 }}
        />
      </div>
    </div>
  );
}

export function FullPageLoader() {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-background">
      {/* Background geometric pattern */}
      <div className="absolute inset-0 overflow-hidden opacity-[0.03]">
        <div className="absolute top-0 left-0 w-1/2 h-1/2 bg-coral" />
        <div className="absolute top-0 right-0 w-1/2 h-1/2 bg-blue-brand" />
        <div className="absolute bottom-0 left-0 w-1/2 h-1/2 bg-yellow-brand" />
        <div className="absolute bottom-0 right-0 w-1/2 h-1/2 bg-pink-brand" />
      </div>

      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.4 }}
        className="relative"
      >
        {/* Main Bauhaus composition */}
        <div className="relative w-24 h-24">
          {/* Orbiting shapes */}
          <motion.div
            className="absolute inset-0"
            animate={{ rotate: 360 }}
            transition={{ duration: 3, repeat: Infinity, ease: "linear" }}
          >
            <div className="absolute -top-2 left-1/2 -translate-x-1/2 w-4 h-4 bg-coral" />
          </motion.div>
          
          <motion.div
            className="absolute inset-0"
            animate={{ rotate: -360 }}
            transition={{ duration: 4, repeat: Infinity, ease: "linear" }}
          >
            <div className="absolute top-1/2 -right-2 -translate-y-1/2 w-4 h-4 rounded-full bg-blue-brand" />
          </motion.div>
          
          <motion.div
            className="absolute inset-0"
            animate={{ rotate: 360 }}
            transition={{ duration: 5, repeat: Infinity, ease: "linear" }}
          >
            <div className="absolute -bottom-2 left-1/2 -translate-x-1/2 w-4 h-4 bg-yellow-brand" 
                 style={{ clipPath: "polygon(50% 0%, 0% 100%, 100% 100%)" }} />
          </motion.div>

          {/* Center composition */}
          <div className="absolute inset-0 flex items-center justify-center">
            <motion.div
              className="relative w-16 h-16 bg-foreground"
              animate={{ rotate: [0, 90, 180, 270, 360] }}
              transition={{ duration: 8, repeat: Infinity, ease: "linear" }}
            >
              {/* Inner animated elements */}
              <motion.div
                className="absolute top-1 left-1 w-6 h-6 bg-coral"
                animate={{ scale: [1, 0.8, 1] }}
                transition={{ duration: 1.5, repeat: Infinity, ease: "easeInOut" }}
              />
              <motion.div
                className="absolute bottom-1 right-1 w-6 h-6 rounded-full bg-blue-brand"
                animate={{ scale: [0.8, 1, 0.8] }}
                transition={{ duration: 1.5, repeat: Infinity, ease: "easeInOut" }}
              />
              <motion.div
                className="absolute top-1 right-1 w-4 h-4 bg-yellow-brand"
                animate={{ rotate: [0, 180, 360] }}
                transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
                style={{ clipPath: "polygon(50% 0%, 0% 100%, 100% 100%)" }}
              />
            </motion.div>
          </div>

          {/* Pulsing ring */}
          <motion.div
            className="absolute inset-0 border-2 border-foreground"
            animate={{ scale: [1, 1.1, 1], opacity: [0.5, 0.2, 0.5] }}
            transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
          />
        </div>
      </motion.div>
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
        className="relative"
      >
        {/* Bauhaus geometric loader */}
        <div className="relative w-20 h-20">
          {/* Spinning outer ring of shapes */}
          <motion.div
            className="absolute inset-0"
            animate={{ rotate: 360 }}
            transition={{ duration: 2.5, repeat: Infinity, ease: "linear" }}
          >
            {/* Corner squares */}
            <motion.div 
              className="absolute -top-1 -left-1 w-4 h-4 bg-coral"
              animate={{ scale: [1, 0.7, 1] }}
              transition={{ duration: 1, repeat: Infinity, ease: "easeInOut" }}
            />
            <motion.div 
              className="absolute -top-1 -right-1 w-4 h-4 bg-blue-brand"
              animate={{ scale: [0.7, 1, 0.7] }}
              transition={{ duration: 1, repeat: Infinity, ease: "easeInOut" }}
            />
            <motion.div 
              className="absolute -bottom-1 -left-1 w-4 h-4 bg-yellow-brand"
              animate={{ scale: [0.7, 1, 0.7] }}
              transition={{ duration: 1, repeat: Infinity, ease: "easeInOut" }}
            />
            <motion.div 
              className="absolute -bottom-1 -right-1 w-4 h-4 bg-foreground"
              animate={{ scale: [1, 0.7, 1] }}
              transition={{ duration: 1, repeat: Infinity, ease: "easeInOut" }}
            />
          </motion.div>

          {/* Center block */}
          <div className="absolute inset-3 flex items-center justify-center">
            <motion.div
              className="w-full h-full bg-foreground relative overflow-hidden"
              animate={{ rotate: [0, -90, -180, -270, -360] }}
              transition={{ duration: 4, repeat: Infinity, ease: "linear" }}
            >
              {/* Animated inner shapes */}
              <motion.div
                className="absolute top-0 left-0 w-1/2 h-1/2 bg-coral"
                animate={{ opacity: [1, 0.5, 1] }}
                transition={{ duration: 0.8, repeat: Infinity, ease: "easeInOut" }}
              />
              <motion.div
                className="absolute top-0 right-0 w-1/2 h-1/2 bg-blue-brand"
                animate={{ opacity: [0.5, 1, 0.5] }}
                transition={{ duration: 0.8, repeat: Infinity, ease: "easeInOut" }}
              />
              <motion.div
                className="absolute bottom-0 left-0 w-1/2 h-1/2 bg-yellow-brand"
                animate={{ opacity: [0.5, 1, 0.5] }}
                transition={{ duration: 0.8, repeat: Infinity, ease: "easeInOut" }}
              />
              <motion.div
                className="absolute bottom-0 right-0 w-1/2 h-1/2 bg-pink-brand"
                animate={{ opacity: [1, 0.5, 1] }}
                transition={{ duration: 0.8, repeat: Infinity, ease: "easeInOut" }}
              />
            </motion.div>
          </div>

          {/* Orbiting circle */}
          <motion.div
            className="absolute inset-0"
            animate={{ rotate: -360 }}
            transition={{ duration: 3, repeat: Infinity, ease: "linear" }}
          >
            <div className="absolute top-1/2 -right-3 -translate-y-1/2 w-3 h-3 rounded-full bg-green-brand" />
          </motion.div>
        </div>
      </motion.div>
    </div>
  );
}

// Compact inline loader for buttons and small spaces
export function InlineLoader({ className }: { className?: string }) {
  return (
    <div className={cn("flex items-center gap-1", className)}>
      {[0, 1, 2].map((i) => (
        <motion.div
          key={i}
          className="w-2 h-2 bg-current"
          animate={{ 
            scale: [1, 1.3, 1],
            opacity: [0.5, 1, 0.5]
          }}
          transition={{ 
            duration: 0.6, 
            repeat: Infinity, 
            delay: i * 0.15,
            ease: "easeInOut"
          }}
        />
      ))}
    </div>
  );
}

// Minimal dot loader
export function DotLoader({ className }: { className?: string }) {
  return (
    <div className={cn("flex items-center justify-center gap-2", className)}>
      {[0, 1, 2, 3].map((i) => (
        <motion.div
          key={i}
          className={cn(
            "w-3 h-3",
            i === 0 && "bg-coral",
            i === 1 && "bg-blue-brand",
            i === 2 && "bg-yellow-brand",
            i === 3 && "bg-foreground"
          )}
          animate={{ 
            y: [-4, 4, -4],
            rotate: [0, 180, 360]
          }}
          transition={{ 
            duration: 0.8, 
            repeat: Infinity, 
            delay: i * 0.1,
            ease: "easeInOut"
          }}
        />
      ))}
    </div>
  );
}
