import { useTheme } from "@/hooks/useTheme";
import { Toaster as Sonner, toast } from "sonner";

type ToasterProps = React.ComponentProps<typeof Sonner>;

const Toaster = ({ ...props }: ToasterProps) => {
  const { theme = "light" } = useTheme();

  return (
    <Sonner
      theme={theme as ToasterProps["theme"]}
      className="toaster group"
      position="top-center"
      toastOptions={{
        classNames: {
          toast:
            "group toast group-[.toaster]:bg-foreground group-[.toaster]:text-background group-[.toaster]:border-2 group-[.toaster]:border-foreground group-[.toaster]:rounded-none group-[.toaster]:shadow-[4px_4px_0_hsl(var(--foreground)/0.3)] group-[.toaster]:font-bold group-[.toaster]:uppercase group-[.toaster]:tracking-wide group-[.toaster]:text-sm",
          description: "group-[.toast]:text-background/70 group-[.toast]:font-normal group-[.toast]:normal-case group-[.toast]:tracking-normal",
          actionButton: "group-[.toast]:bg-accent group-[.toast]:text-accent-foreground group-[.toast]:border-2 group-[.toast]:border-accent group-[.toast]:rounded-none group-[.toast]:font-black group-[.toast]:uppercase group-[.toast]:tracking-wide",
          cancelButton: "group-[.toast]:bg-transparent group-[.toast]:text-background/70 group-[.toast]:border-2 group-[.toast]:border-background/30 group-[.toast]:rounded-none group-[.toast]:font-bold group-[.toast]:uppercase",
          success:
            "group-[.toaster]:bg-foreground group-[.toaster]:text-background group-[.toaster]:border-foreground",
          error:
            "group-[.toaster]:bg-destructive group-[.toaster]:text-destructive-foreground group-[.toaster]:border-2 group-[.toaster]:border-destructive group-[.toaster]:shadow-[4px_4px_0_hsl(var(--destructive)/0.3)]",
          warning:
            "group-[.toaster]:bg-yellow-brand group-[.toaster]:text-foreground group-[.toaster]:border-2 group-[.toaster]:border-yellow-brand group-[.toaster]:shadow-[4px_4px_0_hsl(var(--yellow)/0.3)]",
          info:
            "group-[.toaster]:bg-foreground group-[.toaster]:text-background group-[.toaster]:border-foreground",
        },
      }}
      {...props}
    />
  );
};

export { Toaster, toast };
