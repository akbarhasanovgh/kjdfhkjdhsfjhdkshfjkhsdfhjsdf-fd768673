import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center border-2 px-3 py-1 text-xs font-bold uppercase tracking-wide transition-all duration-200 ease-[cubic-bezier(0.175,0.885,0.32,1.275)] hover:scale-105 hover:-translate-y-px active:scale-95 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 cursor-default select-none",
  {
    variants: {
      variant: {
        default: "border-foreground bg-foreground text-background hover:shadow-[2px_2px_0_hsl(var(--foreground)/0.3)]",
        secondary: "border-foreground/30 bg-secondary text-secondary-foreground hover:border-foreground/50",
        destructive: "border-destructive bg-destructive text-destructive-foreground hover:shadow-[2px_2px_0_hsl(var(--destructive)/0.3)]",
        outline: "border-foreground text-foreground bg-transparent hover:bg-foreground/5",
        coral: "border-coral bg-coral text-white hover:shadow-[2px_2px_0_hsl(var(--coral)/0.3)]",
        blue: "border-blue-brand bg-blue-brand text-white hover:shadow-[2px_2px_0_hsl(var(--blue)/0.3)]",
        yellow: "border-yellow-brand bg-yellow-brand text-foreground hover:shadow-[2px_2px_0_hsl(var(--yellow)/0.3)]",
        pink: "border-pink-brand bg-pink-brand text-foreground hover:shadow-[2px_2px_0_hsl(var(--pink)/0.3)]",
        success: "border-green-brand bg-green-brand text-white hover:shadow-[2px_2px_0_hsl(var(--green)/0.3)]",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  },
);

export interface BadgeProps extends React.HTMLAttributes<HTMLDivElement>, VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return <div className={cn(badgeVariants({ variant }), className)} {...props} />;
}

export { Badge, badgeVariants };
