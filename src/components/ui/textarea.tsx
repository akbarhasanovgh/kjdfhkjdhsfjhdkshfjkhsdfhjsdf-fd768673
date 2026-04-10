import * as React from "react";

import { cn } from "@/lib/utils";

export interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {}

const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(({ className, ...props }, ref) => {
  return (
    <textarea
      className={cn(
        "flex min-h-[80px] w-full border-2 border-foreground/40 bg-background px-4 py-3 text-sm ring-offset-background",
        "placeholder:text-muted-foreground",
        "focus-visible:outline-none focus-visible:border-foreground focus-visible:shadow-[3px_3px_0_hsl(var(--foreground))] focus-visible:ring-0",
        "hover:border-foreground/70",
        "disabled:cursor-not-allowed disabled:opacity-50",
        "transition-all duration-200 ease-[cubic-bezier(0.175,0.885,0.32,1.275)]",
        className,
      )}
      ref={ref}
      {...props}
    />
  );
});
Textarea.displayName = "Textarea";

export { Textarea };
