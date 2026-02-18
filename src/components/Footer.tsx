import { Link } from "react-router-dom";
import { GraduationCap } from "lucide-react";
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
      <div className="container mx-auto px-4 sm:px-6">
        <div className="py-10 sm:py-12">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
            <div className="flex items-center gap-2.5">
              <div className="w-7 h-7 rounded-lg bg-foreground flex items-center justify-center">
                <GraduationCap className="w-4 h-4 text-background" strokeWidth={1.5} />
              </div>
              <span className="font-semibold text-sm tracking-tight">EduPath</span>
            </div>
            <div className="flex flex-wrap gap-6">
              {footerLinks.map((link) => (
                <Link
                  key={link.to}
                  to={link.to}
                  className="text-sm text-muted-foreground hover:text-foreground transition-colors"
                >
                  {link.label}
                </Link>
              ))}
            </div>
          </div>
        </div>
        <div className="py-4 border-t border-border/60">
          <p className="text-xs text-muted-foreground">
            © {currentYear} EduPath · {pt("disclaimer", "Bu platforma orqali o'qishingiz samaradorligini oshirishingiz mumkin.")}
          </p>
        </div>
      </div>
    </footer>
  );
}
