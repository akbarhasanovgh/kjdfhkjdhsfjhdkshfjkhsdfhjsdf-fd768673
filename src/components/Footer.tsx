import { Link } from "react-router-dom";
import { ArrowUpRight } from "lucide-react";
import edupathLogo from "@/assets/edupath-logo.png";
import { cn } from "@/lib/utils";
import { usePT } from "@/hooks/usePlatformTexts";

export function Footer() {
  const pt = usePT("footer");
  const currentYear = new Date().getFullYear();

  const footerLinks = [
    { label: "Maxfiylik", to: "/privacy-policy" },
    { label: "Shartlar", to: "/terms-of-service" },
    { label: "Obuna", to: "/pricing" },
  ];

  return (
    <footer className="relative mt-auto overflow-hidden border-t border-border/60 bg-background">
      {/* Ambient glow */}
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute -top-40 left-1/2 -translate-x-1/2 h-[320px] w-[640px] rounded-full bg-gradient-to-br from-primary/10 via-sky-500/5 to-transparent blur-3xl" />
      </div>

      <div className="relative container mx-auto px-4 sm:px-6">
        {/* Main */}
        <div className="py-12 sm:py-16">
          <div className="rounded-3xl bg-card/40 backdrop-blur-xl border border-border/60 p-6 sm:p-10">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
              {/* Brand */}
              <div>
                <Link to="/" className="inline-flex items-center gap-3 group mb-5">
                  <div className="w-11 h-11 rounded-2xl bg-card/60 backdrop-blur-xl border border-border/60 flex items-center justify-center transition-transform duration-200 group-hover:scale-105">
                    <img src={edupathLogo} alt="EduPath" className="w-7 h-7 object-contain dark:invert" />
                  </div>
                  <span className="font-semibold text-xl tracking-tight">EduPath</span>
                </Link>
                <p className="text-muted-foreground max-w-sm leading-relaxed text-sm">
                  {pt("description", "Sun'iy intellekt yordamida universitetga qabul jarayonida ishonchli yo'ldoshingiz.")}
                </p>
              </div>

              {/* Links */}
              <div className="flex flex-wrap gap-2 md:justify-end md:items-start">
                {footerLinks.map((link) => (
                  <Link
                    key={link.to}
                    to={link.to}
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-medium",
                      "bg-card/60 backdrop-blur-xl border border-border/60",
                      "text-foreground/80 hover:text-foreground hover:border-primary/40 hover:bg-card/80",
                      "transition-all duration-200 group"
                    )}
                  >
                    {link.label}
                    <ArrowUpRight className="w-3.5 h-3.5 opacity-60 group-hover:opacity-100 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all" />
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Bottom */}
        <div className="py-6 border-t border-border/40">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
            <p className="text-xs text-muted-foreground text-center sm:text-left max-w-2xl">
              {pt("disclaimer", "Bu platforma orqali o'qishingiz samaradorligini oshirishingiz mumkin. Biz hech qanday universitet bilan aloqaga ega emasmiz.")}
            </p>
            <p className="text-xs text-muted-foreground font-medium shrink-0">
              © {currentYear} EduPath
            </p>
          </div>
        </div>
      </div>
    </footer>
  );
}
