import { Link } from "react-router-dom";
import { GraduationCap } from "lucide-react";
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
    <footer className="border-t border-border bg-background mt-auto">
      <div className="container mx-auto px-5 sm:px-6">
        <div className="py-12 sm:py-16">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {/* Brand */}
            <div>
              <Link to="/" className="inline-flex items-center gap-2.5 group mb-4">
                <div className="w-8 h-8 bg-foreground rounded-lg flex items-center justify-center transition-transform duration-150 group-hover:scale-105">
                  <GraduationCap className="w-4 h-4 text-background" />
                </div>
                <span className="font-semibold text-lg tracking-tight">EduPath</span>
              </Link>
              <p className="text-muted-foreground text-sm max-w-sm leading-relaxed">
                {pt("description", "Sun'iy intellekt yordamida universitetga qabul jarayonida ishonchli yo'ldoshingiz.")}
              </p>
            </div>

            {/* Links */}
            <div className="flex flex-wrap gap-6 md:justify-end md:items-start">
              {footerLinks.map((link) => (
                <Link
                  key={link.to}
                  to={link.to}
                  className={cn(
                    "text-sm font-medium",
                    "text-muted-foreground hover:text-foreground",
                    "transition-colors duration-150"
                  )}
                >
                  {link.label}
                </Link>
              ))}
            </div>
          </div>
        </div>

        {/* Bottom */}
        <div className="py-5 border-t border-border/50">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
            <p className="text-xs text-muted-foreground/70 text-center sm:text-left">
              {pt("disclaimer", "Bu platforma orqali o'qishingiz samaradorligini oshirishingiz mumkin.")}
            </p>
            <p className="text-xs text-muted-foreground/70">
              © {currentYear} EduPath
            </p>
          </div>
        </div>
      </div>
    </footer>
  );
}
