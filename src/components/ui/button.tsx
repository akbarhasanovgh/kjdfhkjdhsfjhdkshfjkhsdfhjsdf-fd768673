import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap text-sm font-bold ring-offset-background transition-all duration-200 ease-[cubic-bezier(0.175,0.885,0.32,1.275)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 active:scale-[0.95] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none active:duration-75 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0 uppercase tracking-wide ripple-container",
  {
    variants: {
      variant: {
        default: "bg-foreground text-background border-2 border-foreground shadow-[0_0_0_hsl(var(--foreground))] hover:shadow-[4px_4px_0_hsl(var(--foreground))] hover:-translate-x-[2px] hover:-translate-y-[2px]",
        destructive: "bg-destructive text-destructive-foreground border-2 border-destructive shadow-[0_0_0_hsl(var(--destructive))] hover:shadow-[4px_4px_0_hsl(var(--destructive))] hover:-translate-x-[2px] hover:-translate-y-[2px]",
        outline: "border-2 border-foreground bg-transparent text-foreground shadow-[0_0_0_hsl(var(--foreground)/0.3)] hover:shadow-[4px_4px_0_hsl(var(--foreground)/0.3)] hover:-translate-x-[2px] hover:-translate-y-[2px] hover:bg-foreground hover:text-background",
        secondary: "bg-secondary text-secondary-foreground border-2 border-secondary hover:bg-secondary/80",
        ghost: "hover:bg-secondary hover:text-foreground border-2 border-transparent",
        link: "text-foreground underline-offset-4 border-none link-underline",
        coral: "bg-coral text-white border-2 border-coral shadow-[0_0_0_hsl(var(--coral))] hover:shadow-[4px_4px_0_hsl(var(--coral))] hover:-translate-x-[2px] hover:-translate-y-[2px]",
        blue: "bg-blue-brand text-white border-2 border-blue-brand shadow-[0_0_0_hsl(var(--blue))] hover:shadow-[4px_4px_0_hsl(var(--blue))] hover:-translate-x-[2px] hover:-translate-y-[2px]",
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

function createRipple(event: React.MouseEvent<HTMLButtonElement>) {
  const button = event.currentTarget;
  const rect = button.getBoundingClientRect();
  const size = Math.max(rect.width, rect.height);
  const x = event.clientX - rect.left - size / 2;
  const y = event.clientY - rect.top - size / 2;

  const ripple = document.createElement("span");
  ripple.className = "ripple-effect";
  ripple.style.width = ripple.style.height = `${size}px`;
  ripple.style.left = `${x}px`;
  ripple.style.top = `${y}px`;
  button.appendChild(ripple);

  ripple.addEventListener("animationend", () => ripple.remove());
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, onClick, ...props }, ref) => {
    if (asChild) {
      return <Slot className={cn(buttonVariants({ variant, size, className }))} ref={ref} {...props} />;
    }
    return (
      <button
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        onClick={(e) => {
          createRipple(e);
          onClick?.(e);
        }}
        {...props}
      />
    );
  },
);
Button.displayName = "Button";

export { Button, buttonVariants };
