import { Link } from "react-router-dom";

import edupathLogo from "@/assets/edupath-logo.png";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import { usePT } from "@/hooks/usePlatformTexts";
import { ArrowSquareUpRight } from "@phosphor-icons/react";

export function Footer() {
  const pt = usePT("footer");
  const currentYear = new Date().getFullYear();

  const footerLinks = [
    { label: "Maxfiylik", to: "/privacy-policy" },
    { label: "Shartlar", to: "/terms-of-service" },
    { label: "Obuna", to: "/pricing" },
  ];

  return (
    <footer className="border-t-2 border-foreground bg-background mt-auto">
      <div className="container mx-auto px-4 sm:px-6">
        {/* Main Footer */}
        <div className="py-12 sm:py-16">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
            {/* Left - Brand */}
            <div>
              <Link to="/" className="inline-flex items-center gap-3 group mb-6">
                <div className="w-12 h-12 flex items-center justify-center transition-transform duration-200 group-hover:rotate-[-5deg]">
                  <img src={edupathLogo} alt="EduPath" className="w-12 h-12 object-contain dark:invert" />
                </div>
                <span className="font-black text-2xl tracking-tight uppercase">EduPath</span>
              </Link>
              <p className="text-muted-foreground max-w-sm leading-relaxed">
                {pt("description", "Sun'iy intellekt yordamida universitetga qabul jarayonida ishonchli yo'ldoshingiz.")}
              </p>
            </div>

            {/* Right - Links */}
            <div className="flex flex-wrap gap-8 md:justify-end">
              {footerLinks.map((link) => (
                <Link
                  key={link.to}
                  to={link.to}
                  className={cn(
                    "font-bold uppercase tracking-wide text-sm",
                    "text-foreground/70 hover:text-foreground",
                    "transition-colors duration-200",
                    "flex items-center gap-1 group"
                  )}
                >
                  {link.label}
                  <ArrowSquareUpRight className="w-4 h-4 opacity-0 group-hover:opacity-100 transition-opacity" />
                </Link>
              ))}
            </div>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="py-6 border-t border-foreground/10">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
            <p className="text-xs text-muted-foreground text-center sm:text-left">
              {pt("disclaimer", "Bu platforma orqali o'qishingiz samaradorligini oshirishingiz mumkin. Biz hech qanday universitet bilan aloqaga ega emasmiz.")}
            </p>
            <p className="text-xs text-muted-foreground font-medium">
              © {currentYear} EduPath
            </p>
          </div>
        </div>
      </div>
    </footer>
  );
}
