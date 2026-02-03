import { Link } from "react-router-dom";
import { GraduationCap } from "lucide-react";
import { motion } from "framer-motion";

export function Footer() {
  const currentYear = new Date().getFullYear();

  const footerLinks = [
    { label: "Privacy Policy", to: "/privacy-policy" },
    { label: "Terms of Service", to: "/terms-of-service" },
    { label: "Pricing", to: "/pricing" },
  ];

  return (
    <footer className="border-t border-border/50 bg-secondary/30 mt-auto">
      <div className="container mx-auto px-4 sm:px-6 py-12 sm:py-16">
        <div className="max-w-4xl mx-auto">
          {/* Logo and Description */}
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
            className="text-center mb-10"
          >
            <Link to="/" className="inline-flex items-center gap-2.5 mb-4 group">
              <div className="w-10 h-10 rounded-2xl bg-foreground flex items-center justify-center transition-transform duration-300 group-hover:scale-105">
                <GraduationCap className="w-5 h-5 text-background" />
              </div>
              <span className="font-semibold text-lg tracking-tight">EduPath</span>
            </Link>
            <p className="text-muted-foreground text-sm max-w-sm mx-auto leading-relaxed">
              Your AI-powered companion for navigating the university admissions journey with confidence.
            </p>
          </motion.div>

          {/* Links */}
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="flex flex-wrap justify-center gap-6 sm:gap-8 mb-10"
          >
            {footerLinks.map((link) => (
              <Link
                key={link.to}
                to={link.to}
                className="text-sm text-muted-foreground hover:text-foreground transition-colors link-underline"
              >
                {link.label}
              </Link>
            ))}
          </motion.div>

          {/* Divider */}
          <div className="w-16 h-px bg-border mx-auto mb-8" />

          {/* Disclaimer */}
          <motion.p 
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5, delay: 0.2 }}
            className="text-xs text-muted-foreground/60 text-center max-w-lg mx-auto leading-relaxed mb-6"
          >
            This platform provides educational guidance and curated materials. 
            We are not affiliated with any university and do not guarantee admission.
          </motion.p>

          {/* Copyright */}
          <motion.p 
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5, delay: 0.3 }}
            className="text-xs text-muted-foreground/80 text-center"
          >
            © {currentYear} EduPath. All rights reserved.
          </motion.p>
        </div>
      </div>
    </footer>
  );
}