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
      gap={12}
      offset={20}
      duration={4000}
      visibleToasts={3}
      icons={{
        success: <CheckCircle2 className="h-5 w-5 stroke-[2.5]" />,
        error: <XCircle className="h-5 w-5 stroke-[2.5]" />,
        info: <Info className="h-5 w-5 stroke-[2.5]" />,
        warning: <AlertTriangle className="h-5 w-5 stroke-[2.5]" />,
        loading: <Loader2 className="h-5 w-5 stroke-[2.5] animate-spin" />,
      }}
      toastOptions={{
        unstyled: true,
        classNames: {
          toast: [
            "group/toast pointer-events-auto relative w-full flex items-start gap-3 p-4 pr-10",
            "rounded-none border-2 font-bold uppercase tracking-wide text-sm leading-tight",
            "shadow-[6px_6px_0_0_hsl(var(--foreground))]",
            "data-[type=success]:bg-foreground data-[type=success]:text-background data-[type=success]:border-foreground",
            "data-[type=error]:bg-destructive data-[type=error]:text-destructive-foreground data-[type=error]:border-foreground data-[type=error]:shadow-[6px_6px_0_0_hsl(var(--foreground))]",
            "data-[type=info]:bg-background data-[type=info]:text-foreground data-[type=info]:border-foreground",
            "data-[type=warning]:bg-yellow-brand data-[type=warning]:text-foreground data-[type=warning]:border-foreground",
            "data-[type=loading]:bg-background data-[type=loading]:text-foreground data-[type=loading]:border-foreground",
            "data-[type=default]:bg-foreground data-[type=default]:text-background data-[type=default]:border-foreground",
          ].join(" "),
          title: "font-black uppercase tracking-wide text-sm leading-snug",
          description: "mt-1 font-medium normal-case tracking-normal text-xs opacity-80 leading-snug",
          icon: "shrink-0 mt-0.5 [&>svg]:h-5 [&>svg]:w-5",
          closeButton: [
            "!absolute !top-2 !right-2 !left-auto !translate-x-0 !translate-y-0",
            "!h-6 !w-6 !rounded-none !border-2 !border-current",
            "!bg-transparent hover:!bg-current/10",
            "!text-current opacity-70 hover:opacity-100 transition-opacity",
            "flex items-center justify-center",
          ].join(" "),
          actionButton:
            "!bg-background !text-foreground !border-2 !border-foreground !rounded-none !font-black !uppercase !tracking-wide !px-3 !h-8 !text-xs hover:!translate-x-[-2px] hover:!translate-y-[-2px] hover:!shadow-[3px_3px_0_0_hsl(var(--foreground))] transition-all",
          cancelButton:
            "!bg-transparent !text-current !border-2 !border-current/40 !rounded-none !font-bold !uppercase !tracking-wide !px-3 !h-8 !text-xs",
        },
      }}
      {...props}
    />
  );
};

export { Toaster, toast };
