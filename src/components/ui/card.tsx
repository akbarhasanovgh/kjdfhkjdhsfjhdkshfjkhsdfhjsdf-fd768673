import * as React from "react";

import { cn } from "@/lib/utils";

/**
 * Universal Card — single card philosophy across the platform.
 *
 *  Radius:     rounded-2xl (1rem)              — calm, Apple-like
 *  Border:     1px hairline `border-border`    — never heavy strokes
 *  Surface:    bg-card                         — neutral, no gradients
 *  Shadow:     shadow-xs → hover:shadow-md     — subtle elevation
 *  Hover:      -translate-y-[1px]              — one-pixel lift, never bouncy
 *  Active:     scale-[0.997]                   — quiet press
 *  Motion:     220ms cubic-bezier(0.22,1,0.36,1) — Apple ease
 *
 * Every page should use this primitive. Avoid hand-rolling per-page card
 * styles (gradients, thick borders, brutal shadows, pastel washes).
 *
 * Variants:
 *  - default:  surface card (the canonical look)
 *  - flat:     no border / no shadow — for nested groupings
 *  - inset:    bg-secondary, no border — for muted sections
 *  - elevated: stronger shadow, no border — for floating panels (modals, popovers)
 */

type CardVariant = "default" | "flat" | "inset" | "elevated";

const variantClasses: Record<CardVariant, string> = {
  default:
    "bg-card text-card-foreground border border-border shadow-xs hover:shadow-md hover:-translate-y-[1px]",
  flat:
    "bg-card text-card-foreground",
  inset:
    "bg-secondary text-foreground",
  elevated:
    "bg-card text-card-foreground shadow-lg",
};

interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: CardVariant;
  /** Disable hover lift even on default variant (e.g. non-interactive panels). */
  interactive?: boolean;
}

const Card = React.forwardRef<HTMLDivElement, CardProps>(
  ({ className, variant = "default", interactive = true, ...props }, ref) => (
    <div
      ref={ref}
      className={cn(
        "rounded-2xl",
        "transition-[transform,box-shadow,background-color] duration-[220ms] ease-[cubic-bezier(0.22,1,0.36,1)]",
        variantClasses[variant],
        variant === "default" && !interactive && "hover:translate-y-0 hover:shadow-xs",
        "active:scale-[0.997]",
        className,
      )}
      {...props}
    />
  ),
);
Card.displayName = "Card";

const CardHeader = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => (
    <div ref={ref} className={cn("flex flex-col space-y-1.5 p-6", className)} {...props} />
  ),
);
CardHeader.displayName = "CardHeader";

const CardTitle = React.forwardRef<HTMLParagraphElement, React.HTMLAttributes<HTMLHeadingElement>>(
  ({ className, ...props }, ref) => (
    <h3
      ref={ref}
      className={cn(
        "text-lg font-semibold leading-tight tracking-[-0.02em] text-foreground",
        className,
      )}
      {...props}
    />
  ),
);
CardTitle.displayName = "CardTitle";

const CardDescription = React.forwardRef<HTMLParagraphElement, React.HTMLAttributes<HTMLParagraphElement>>(
  ({ className, ...props }, ref) => (
    <p ref={ref} className={cn("text-sm text-muted-foreground leading-relaxed", className)} {...props} />
  ),
);
CardDescription.displayName = "CardDescription";

const CardContent = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => <div ref={ref} className={cn("p-6 pt-0", className)} {...props} />,
);
CardContent.displayName = "CardContent";

const CardFooter = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => (
    <div ref={ref} className={cn("flex items-center p-6 pt-0", className)} {...props} />
  ),
);
CardFooter.displayName = "CardFooter";

export { Card, CardHeader, CardFooter, CardTitle, CardDescription, CardContent };
