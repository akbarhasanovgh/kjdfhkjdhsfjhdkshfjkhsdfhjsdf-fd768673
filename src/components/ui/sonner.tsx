import { useTheme } from "@/hooks/useTheme";
import { Toaster as Sonner, toast } from "sonner";
import { Check, X, Info, AlertTriangle, Loader2, Bell } from "lucide-react";

type ToasterProps = React.ComponentProps<typeof Sonner>;

/**
 * Apple / OnePrep-inspired toast.
 * - Soft frosted card with rounded-2xl corners
 * - Filled colored icon badge (success=green, error=red, info=blue, warning=yellow)
 * - Strong text contrast against card background
 * - Close button is always visible, sits inside the card on the right
 * - Centered top placement, gentle layered shadow
 */
const IconBadge = ({
  children,
  bg,
}: {
  children: React.ReactNode;
  bg: string;
}) => (
  <div
    className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-white"
    style={{ backgroundColor: bg }}
  >
    {children}
  </div>
);

const Toaster = ({ ...props }: ToasterProps) => {
  const { theme = "light" } = useTheme();

  return (
    <Sonner
      theme={theme as ToasterProps["theme"]}
      className="toaster group"
      position="top-center"
      closeButton
      gap={10}
      offset={20}
      duration={4000}
      visibleToasts={3}
      style={
        {
          // Map sonner CSS variables to our design tokens
          "--normal-bg": "hsl(var(--card))",
          "--normal-border": "hsl(var(--border))",
          "--normal-text": "hsl(var(--foreground))",
          "--success-bg": "hsl(var(--card))",
          "--success-border": "hsl(var(--border))",
          "--success-text": "hsl(var(--foreground))",
          "--error-bg": "hsl(var(--card))",
          "--error-border": "hsl(var(--border))",
          "--error-text": "hsl(var(--foreground))",
          "--info-bg": "hsl(var(--card))",
          "--info-border": "hsl(var(--border))",
          "--info-text": "hsl(var(--foreground))",
          "--warning-bg": "hsl(var(--card))",
          "--warning-border": "hsl(var(--border))",
          "--warning-text": "hsl(var(--foreground))",
          "--gray1": "hsl(var(--muted))",
          "--gray2": "hsl(var(--muted))",
          "--gray12": "hsl(var(--foreground))",
          // Keep close button anchored inside, not outside
          "--toast-close-button-start": "unset",
          "--toast-close-button-end": "10px",
          "--toast-close-button-transform": "translate(0, 0)",
        } as React.CSSProperties
      }
      icons={{
        success: (
          <IconBadge bg="hsl(var(--green))">
            <Check className="h-4 w-4" strokeWidth={3} />
          </IconBadge>
        ),
        error: (
          <IconBadge bg="hsl(var(--destructive))">
            <X className="h-4 w-4" strokeWidth={3} />
          </IconBadge>
        ),
        info: (
          <IconBadge bg="hsl(var(--blue))">
            <Info className="h-4 w-4" strokeWidth={3} />
          </IconBadge>
        ),
        warning: (
          <IconBadge bg="hsl(var(--yellow))">
            <AlertTriangle className="h-4 w-4" strokeWidth={3} />
          </IconBadge>
        ),
        loading: (
          <IconBadge bg="hsl(var(--muted-foreground))">
            <Loader2 className="h-4 w-4 animate-spin" strokeWidth={3} />
          </IconBadge>
        ),
      }}
      toastOptions={{
        classNames: {
          toast: [
            "group toast",
            "!rounded-2xl !backdrop-blur-xl",
            "!bg-card/95 !text-foreground !border !border-border",
            "!ring-1 !ring-foreground/[0.04]",
            "!shadow-[0_10px_38px_-10px_rgba(0,0,0,0.25),0_4px_12px_-4px_rgba(0,0,0,0.1)]",
            "!px-3.5 !py-3 !pr-11 !gap-3 !items-start",
            "!font-sans !min-h-[56px]",
          ].join(" "),
          title:
            "!font-semibold !tracking-tight !text-[14px] !leading-snug !text-foreground",
          description:
            "!mt-0.5 !font-normal !text-[13px] !leading-snug !text-muted-foreground",
          icon: "!shrink-0 !mt-0 !flex !items-center !justify-center !mr-0",
          closeButton: [
            "!relative !top-0 !right-0 !left-auto !transform-none",
            "!h-6 !w-6 !rounded-full !border-0",
            "!bg-muted/70 hover:!bg-muted",
            "!text-muted-foreground hover:!text-foreground",
            "!transition-colors !opacity-100",
          ].join(" "),
          actionButton:
            "!bg-foreground !text-background !border-0 !rounded-lg !font-semibold !px-3 !h-8 !text-xs hover:!opacity-90",
          cancelButton:
            "!bg-muted !text-foreground !border-0 !rounded-lg !font-medium !px-3 !h-8 !text-xs hover:!bg-muted/80",
          default: "",
        },
      }}
      {...props}
    />
  );
};

export { Toaster, toast };
