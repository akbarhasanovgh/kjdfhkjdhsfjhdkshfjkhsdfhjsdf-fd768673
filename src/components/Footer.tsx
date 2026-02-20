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
        <div className="py-12 sm:py-16">
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-8">
            {/* Brand */}
            <div className="flex items-center gap-6">
              <Link to="/" className="flex items-center gap-2.5 group">
                <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-accent to-blue-brand flex items-center justify-center">
                  <GraduationCap className="w-5 h-5 text-white" />
                </div>
                <span className="font-bold text-lg tracking-tight">EduPath</span>
              </Link>
            </div>

            {/* Links */}
            <div className="flex flex-wrap items-center gap-6">
              {footerLinks.map((link) => (
                <Link
                  key={link.to}
                  to={link.to}
                  className="text-sm text-muted-foreground hover:text-foreground transition-colors duration-200"
                >
                  {link.label}
                </Link>
              ))}
            </div>
          </div>
        </div>

        {/* Bottom */}
        <div className="py-6 border-t border-border/50">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
            <p className="text-xs text-muted-foreground">
              {pt("disclaimer", "Bu platforma orqali o'qishingiz samaradorligini oshirishingiz mumkin.")}
            </p>
            <p className="text-xs text-muted-foreground">
              © {currentYear} EduPath
            </p>
          </div>
        </div>
      </div>
    </footer>
  );
}
