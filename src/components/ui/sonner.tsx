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
        style: {
          borderRadius: '0px',
          border: '2px solid',
          fontWeight: 700,
          textTransform: 'uppercase' as const,
          letterSpacing: '0.05em',
          fontSize: '0.875rem',
          boxShadow: '4px 4px 0 rgba(0,0,0,0.3)',
        },
        classNames: {
          toast:
            "group toast !rounded-none !border-2 !border-foreground !bg-foreground !text-background !shadow-[4px_4px_0_rgba(0,0,0,0.3)] !font-bold !uppercase !tracking-wide !text-sm",
          description: "!text-background/70 !font-normal !normal-case !tracking-normal",
          actionButton: "!bg-accent !text-accent-foreground !border-2 !border-accent !rounded-none !font-black !uppercase !tracking-wide",
          cancelButton: "!bg-transparent !text-background/70 !border-2 !border-background/30 !rounded-none !font-bold !uppercase",
          success:
            "!bg-foreground !text-background !border-foreground",
          error:
            "!bg-destructive !text-destructive-foreground !border-2 !border-destructive !shadow-[4px_4px_0_rgba(220,38,38,0.3)]",
          warning:
            "!bg-yellow-brand !text-foreground !border-2 !border-yellow-brand !shadow-[4px_4px_0_rgba(234,179,8,0.3)]",
          info:
            "!bg-foreground !text-background !border-foreground",
        },
      }}
      {...props}
    />
  );
};

export { Toaster, toast };
