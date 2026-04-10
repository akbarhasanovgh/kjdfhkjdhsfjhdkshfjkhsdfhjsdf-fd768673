import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap text-sm font-bold ring-offset-background transition-all duration-200 ease-[cubic-bezier(0.175,0.885,0.32,1.275)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 active:scale-[0.96] active:duration-75 hover:scale-[1.02] [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0 uppercase tracking-wide",
  {
    variants: {
      variant: {
        default: "bg-foreground text-background border-2 border-foreground hover:bg-transparent hover:text-foreground hover:shadow-[3px_3px_0_hsl(var(--foreground))] active:shadow-none",
        destructive: "bg-destructive text-destructive-foreground border-2 border-destructive hover:bg-transparent hover:text-destructive hover:shadow-[3px_3px_0_hsl(var(--destructive))] active:shadow-none",
        outline: "border-2 border-foreground bg-transparent text-foreground hover:bg-foreground hover:text-background hover:shadow-[3px_3px_0_hsl(var(--foreground)/0.3)] active:shadow-none",
        secondary: "bg-secondary text-secondary-foreground border-2 border-secondary hover:bg-secondary/80",
        ghost: "hover:bg-secondary hover:text-foreground border-2 border-transparent",
        link: "text-foreground underline-offset-4 hover:underline border-none hover:scale-100 active:scale-100",
        coral: "bg-coral text-white border-2 border-coral hover:bg-transparent hover:text-coral hover:shadow-[3px_3px_0_hsl(var(--coral))] active:shadow-none",
        blue: "bg-blue-brand text-white border-2 border-blue-brand hover:bg-transparent hover:text-blue-brand hover:shadow-[3px_3px_0_hsl(var(--blue))] active:shadow-none",
      },
      size: {
        default: "h-11 px-6 py-2",
        sm: "h-9 px-4 text-sm",
        lg: "h-14 px-8",
        xl: "h-16 px-10 text-base",
        icon: "h-11 w-11",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    return <Comp className={cn(buttonVariants({ variant, size, className }))} ref={ref} {...props} />;
  },
);
Button.displayName = "Button";

export { Button, buttonVariants };
