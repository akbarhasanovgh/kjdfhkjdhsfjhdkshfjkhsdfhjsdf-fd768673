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
      icons={{
        success: <CheckCircle2 className="h-[18px] w-[18px]" strokeWidth={2.25} />,
        error: <XCircle className="h-[18px] w-[18px]" strokeWidth={2.25} />,
        info: <Info className="h-[18px] w-[18px]" strokeWidth={2.25} />,
        warning: <AlertTriangle className="h-[18px] w-[18px]" strokeWidth={2.25} />,
        loading: <Loader2 className="h-[18px] w-[18px] animate-spin" strokeWidth={2.25} />,
      }}
      toastOptions={{
        unstyled: true,
        classNames: {
          toast: [
            // Base shape — rounded, refined, Apple-like
            "group/toast pointer-events-auto relative w-full flex items-start gap-3 px-4 py-3.5 pr-10",
            "rounded-2xl border backdrop-blur-xl",
            "font-sans text-sm leading-snug",
            "shadow-[0_10px_38px_-10px_rgba(0,0,0,0.25),0_4px_12px_-4px_rgba(0,0,0,0.1)]",
            "ring-1 ring-foreground/5",
            // Variants — frosted, semantic colors
            "data-[type=success]:bg-card/95 data-[type=success]:text-foreground data-[type=success]:border-border data-[type=success]:[&_[data-icon]]:text-[hsl(var(--green))]",
            "data-[type=error]:bg-card/95 data-[type=error]:text-foreground data-[type=error]:border-border data-[type=error]:[&_[data-icon]]:text-destructive",
            "data-[type=info]:bg-card/95 data-[type=info]:text-foreground data-[type=info]:border-border data-[type=info]:[&_[data-icon]]:text-[hsl(var(--blue))]",
            "data-[type=warning]:bg-card/95 data-[type=warning]:text-foreground data-[type=warning]:border-border data-[type=warning]:[&_[data-icon]]:text-[hsl(var(--yellow))]",
            "data-[type=loading]:bg-card/95 data-[type=loading]:text-foreground data-[type=loading]:border-border data-[type=loading]:[&_[data-icon]]:text-muted-foreground",
            "data-[type=default]:bg-card/95 data-[type=default]:text-foreground data-[type=default]:border-border data-[type=default]:[&_[data-icon]]:text-foreground",
          ].join(" "),
          title: "font-semibold tracking-tight text-[14px] leading-snug text-foreground",
          description: "mt-0.5 font-normal text-[13px] leading-snug text-muted-foreground",
          icon: "shrink-0 mt-0.5 flex items-center justify-center",
          closeButton: [
            "!absolute !top-2.5 !right-2.5 !left-auto !translate-x-0 !translate-y-0",
            "!h-6 !w-6 !rounded-full !border-0",
            "!bg-muted/60 hover:!bg-muted",
            "!text-muted-foreground hover:!text-foreground",
            "transition-colors flex items-center justify-center",
          ].join(" "),
          actionButton:
            "!bg-foreground !text-background !border-0 !rounded-lg !font-semibold !px-3 !h-8 !text-xs hover:!opacity-90 transition-opacity",
          cancelButton:
            "!bg-muted !text-foreground !border-0 !rounded-lg !font-medium !px-3 !h-8 !text-xs hover:!bg-muted/80 transition-colors",
        },
      }}
      {...props}
    />
  );
};

export { Toaster, toast };
