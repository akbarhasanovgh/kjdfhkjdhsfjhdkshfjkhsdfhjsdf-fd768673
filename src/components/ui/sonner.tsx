import { useTheme } from "@/hooks/useTheme";
import { Toaster as Sonner, toast } from "sonner";
import { CheckCircle2, XCircle, Info, AlertTriangle, Loader2 } from "lucide-react";

type ToasterProps = React.ComponentProps<typeof Sonner>;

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
          // Map sonner CSS variables to our design tokens so theming is consistent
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
        } as React.CSSProperties
      }
      icons={{
        success: <CheckCircle2 className="h-[18px] w-[18px]" style={{ color: "hsl(var(--green))" }} strokeWidth={2.25} />,
        error: <XCircle className="h-[18px] w-[18px]" style={{ color: "hsl(var(--destructive))" }} strokeWidth={2.25} />,
        info: <Info className="h-[18px] w-[18px]" style={{ color: "hsl(var(--blue))" }} strokeWidth={2.25} />,
        warning: <AlertTriangle className="h-[18px] w-[18px]" style={{ color: "hsl(var(--yellow))" }} strokeWidth={2.25} />,
        loading: <Loader2 className="h-[18px] w-[18px] text-muted-foreground animate-spin" strokeWidth={2.25} />,
      }}
      toastOptions={{
        classNames: {
          toast: [
            "group toast",
            "!rounded-2xl !backdrop-blur-xl",
            "!ring-1 !ring-foreground/5",
            "!shadow-[0_10px_38px_-10px_rgba(0,0,0,0.25),0_4px_12px_-4px_rgba(0,0,0,0.1)]",
            "!px-4 !py-3.5 !pr-10 !gap-3",
            "!font-sans",
          ].join(" "),
          title: "!font-semibold !tracking-tight !text-[14px] !leading-snug",
          description: "!mt-0.5 !font-normal !text-[13px] !leading-snug !text-muted-foreground",
          icon: "!shrink-0 !mt-0.5 !flex !items-center !justify-center",
          closeButton: [
            "!absolute !top-2.5 !right-2.5 !left-auto !translate-x-0 !translate-y-0",
            "!h-6 !w-6 !rounded-full !border-0",
            "!bg-muted/60 hover:!bg-muted",
            "!text-muted-foreground hover:!text-foreground",
            "!transition-colors",
          ].join(" "),
          actionButton:
            "!bg-foreground !text-background !border-0 !rounded-lg !font-semibold !px-3 !h-8 !text-xs hover:!opacity-90",
          cancelButton:
            "!bg-muted !text-foreground !border-0 !rounded-lg !font-medium !px-3 !h-8 !text-xs hover:!bg-muted/80",
        },
      }}
      {...props}
    />
  );
};

export { Toaster, toast };
