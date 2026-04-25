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
        success: <CheckCircle2 className="h-[18px] w-[18px] text-[hsl(var(--green))]" strokeWidth={2.25} />,
        error: <XCircle className="h-[18px] w-[18px] text-destructive" strokeWidth={2.25} />,
        info: <Info className="h-[18px] w-[18px] text-[hsl(var(--blue))]" strokeWidth={2.25} />,
        warning: <AlertTriangle className="h-[18px] w-[18px] text-[hsl(var(--yellow))]" strokeWidth={2.25} />,
        loading: <Loader2 className="h-[18px] w-[18px] text-muted-foreground animate-spin" strokeWidth={2.25} />,
      }}
      toastOptions={{
        classNames: {
          toast: [
            "group toast",
            "!rounded-2xl !border !border-border !bg-card/95 !text-foreground",
            "!backdrop-blur-xl !ring-1 !ring-foreground/5",
            "!shadow-[0_10px_38px_-10px_rgba(0,0,0,0.25),0_4px_12px_-4px_rgba(0,0,0,0.1)]",
            "!px-4 !py-3.5 !pr-10",
            "!font-sans",
          ].join(" "),
          title: "!font-semibold !tracking-tight !text-[14px] !leading-snug !text-foreground",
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
