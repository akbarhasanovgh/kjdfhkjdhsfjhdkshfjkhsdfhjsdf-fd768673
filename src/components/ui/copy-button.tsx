import { useState, useCallback } from "react";

import { Button, type ButtonProps } from "./button";
import { cn } from "@/lib/utils";
import { Check, Copy } from "@phosphor-icons/react";

interface CopyButtonProps extends Omit<ButtonProps, "onClick"> {
  value: string;
  onCopied?: () => void;
}

export function CopyButton({ value, onCopied, className, children, ...props }: CopyButtonProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = useCallback(async () => {
    await navigator.clipboard.writeText(value);
    setCopied(true);
    onCopied?.();
    setTimeout(() => setCopied(false), 2000);
  }, [value, onCopied]);

  return (
    <Button
      onClick={handleCopy}
      className={cn("copy-morph", copied && "copied", className)}
      {...props}
    >
      <Copy className="icon-copy h-4 w-4" />
      <Check className="icon-check h-4 w-4" />
      {children}
    </Button>
  );
}
