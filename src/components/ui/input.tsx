import * as React from "react";

import { cn } from "@/lib/utils";

const Input = React.forwardRef<HTMLInputElement, React.ComponentProps<"input">>(
  ({ className, type, ...props }, ref) => {
    return (
      <input
        type={type}
        className={cn(
          "flex h-12 w-full border-2 border-foreground/40 bg-background px-4 py-2",
          "text-base ring-offset-background",
          "file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground",
          "placeholder:text-muted-foreground",
          "focus-visible:outline-none focus-visible:border-foreground focus-visible:shadow-[3px_3px_0_hsl(var(--foreground))]",
          "focus-visible:ring-0",
          "hover:border-foreground/70",
          "disabled:cursor-not-allowed disabled:opacity-50",
          "transition-all duration-200 ease-[cubic-bezier(0.175,0.885,0.32,1.275)]",
          className,
        )}
        ref={ref}
        {...props}
      />
    );
  },
);
Input.displayName = "Input";

export { Input };
