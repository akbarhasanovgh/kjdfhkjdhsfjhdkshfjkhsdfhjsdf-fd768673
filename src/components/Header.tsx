import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth";
import { usePrefetch } from "@/hooks/usePrefetch";
import { usePT } from "@/hooks/usePlatformTexts";
import { motion, useScroll, useMotionValueEvent } from "framer-motion";
import { GraduationCap, LogOut, User, Compass, Menu, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { useState } from "react";

export function Header() {
  const { user, signOut } = useAuth();
  const { prefetchOnHover } = usePrefetch();
  const pt = usePT("nav");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isSticky, setIsSticky] = useState(false);
  const { scrollY } = useScroll();

  useMotionValueEvent(scrollY, "change", (latest) => {
    setIsSticky(latest > 40);
  });

  return (
    <>
      {/* Spacer so content doesn't jump */}
      <div className="h-20" />

      <motion.header
        initial={{ y: -20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
        className={cn(
          "fixed z-50 left-1/2 -translate-x-1/2 transition-all duration-500 ease-out",
          isSticky
            ? "top-3 w-[calc(100%-1.5rem)] max-w-4xl"
            : "top-5 w-[calc(100%-2rem)] max-w-5xl"
        )}
      >
        <div
          className={cn(
            "rounded-full border transition-all duration-500",
            "backdrop-blur-xl",
            isSticky
              ? "bg-background/70 border-foreground/10 shadow-lg shadow-foreground/5"
              : "bg-background/50 border-foreground/[0.06] shadow-sm"
          )}
        >
          <div className="px-4 sm:px-6 h-14 flex items-center justify-between">
            {/* Logo */}
            <Link to="/" className="flex items-center gap-2.5 group shrink-0">
              <motion.div
                whileHover={{ rotate: -5, scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                className="w-8 h-8 rounded-full bg-foreground flex items-center justify-center"
              >
                <GraduationCap className="w-4.5 h-4.5 text-background" />
              </motion.div>
              <span className="font-black text-base tracking-tight uppercase hidden sm:inline text-foreground">
                EduPath
              </span>
            </Link>

            {/* Desktop Navigation */}
            <nav className="hidden md:flex items-center gap-1">
              {user ? (
                <>
                  <NavItem to="/explore" label={pt("explore", "Tadqiqot")} prefetchOnHover={prefetchOnHover} />
                  <NavItem to="/learning" label="O'rganish" prefetchOnHover={prefetchOnHover} />
                  <NavItem to="/blog" label="Blog" prefetchOnHover={prefetchOnHover} />
                  
                  <div className="w-px h-5 bg-foreground/10 mx-1.5" />
                  
                  <Link to="/profile" {...prefetchOnHover("/profile")}>
                    <button className="h-9 w-9 rounded-full flex items-center justify-center text-foreground/60 hover:text-foreground hover:bg-foreground/5 transition-all duration-200">
                      <User className="w-4 h-4" />
                    </button>
                  </Link>
                  <button
                    onClick={signOut}
                    className="h-9 w-9 rounded-full flex items-center justify-center text-foreground/60 hover:text-destructive hover:bg-destructive/5 transition-all duration-200"
                  >
                    <LogOut className="w-4 h-4" />
                  </button>
                </>
              ) : (
                <>
                  <NavItem to="/explore" label={pt("explore", "Tadqiqot")} prefetchOnHover={prefetchOnHover} />
                  <NavItem to="/learning" label="O'rganish" prefetchOnHover={prefetchOnHover} />
                  <NavItem to="/pricing" label="Narxlar" prefetchOnHover={prefetchOnHover} />

                  <div className="w-px h-5 bg-foreground/10 mx-1.5" />

                  <Link to="/auth">
                    <button className="h-9 px-4 rounded-full text-xs font-semibold uppercase tracking-wide text-foreground/70 hover:text-foreground transition-colors duration-200">
                      {pt("sign_in", "Kirish")}
                    </button>
                  </Link>
                  <Link to="/auth?mode=signup">
                    <motion.button
                      whileTap={{ scale: 0.97 }}
                      className="h-9 px-5 rounded-full bg-foreground text-background text-xs font-bold uppercase tracking-wide hover:bg-foreground/90 transition-colors duration-200"
                    >
                      {pt("get_started", "Boshlash")}
                    </motion.button>
                  </Link>
                </>
              )}
            </nav>

            {/* Mobile: action buttons */}
            <div className="flex md:hidden items-center gap-1">
              {!user && (
                <Link to="/auth?mode=signup">
                  <motion.button
                    whileTap={{ scale: 0.97 }}
                    className="h-8 px-4 rounded-full bg-foreground text-background text-[11px] font-bold uppercase tracking-wide"
                  >
                    {pt("get_started", "Boshlash")}
                  </motion.button>
                </Link>
              )}
              <button
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                className="h-9 w-9 rounded-full flex items-center justify-center text-foreground/70 hover:text-foreground hover:bg-foreground/5 transition-all"
              >
                {mobileMenuOpen ? <X className="w-4.5 h-4.5" /> : <Menu className="w-4.5 h-4.5" />}
              </button>
            </div>
          </div>
        </div>

        {/* Mobile dropdown menu */}
        <motion.div
          initial={false}
          animate={mobileMenuOpen ? { opacity: 1, y: 0, scale: 1 } : { opacity: 0, y: -8, scale: 0.97 }}
          transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
          className={cn(
            "md:hidden mt-2 mx-2 rounded-2xl border backdrop-blur-xl overflow-hidden",
            "bg-background/80 border-foreground/10 shadow-xl shadow-foreground/5",
            !mobileMenuOpen && "pointer-events-none"
          )}
        >
          <div className="p-3 flex flex-col gap-0.5">
            {user ? (
              <>
                <MobileNavItem to="/explore" label={pt("explore", "Tadqiqot")} icon={<Compass className="w-4 h-4" />} onClick={() => setMobileMenuOpen(false)} />
                <MobileNavItem to="/learning" label="O'rganish" icon={<GraduationCap className="w-4 h-4" />} onClick={() => setMobileMenuOpen(false)} />
                <MobileNavItem to="/blog" label="Blog" onClick={() => setMobileMenuOpen(false)} />
                <MobileNavItem to="/profile" label="Profil" icon={<User className="w-4 h-4" />} onClick={() => setMobileMenuOpen(false)} />
                <div className="h-px bg-foreground/5 my-1" />
                <button
                  onClick={() => { signOut(); setMobileMenuOpen(false); }}
                  className="flex items-center gap-3 h-11 px-4 rounded-xl text-sm font-medium text-destructive/80 hover:text-destructive hover:bg-destructive/5 transition-colors"
                >
                  <LogOut className="w-4 h-4" />
                  Chiqish
                </button>
              </>
            ) : (
              <>
                <MobileNavItem to="/explore" label={pt("explore", "Tadqiqot")} onClick={() => setMobileMenuOpen(false)} />
                <MobileNavItem to="/learning" label="O'rganish" onClick={() => setMobileMenuOpen(false)} />
                <MobileNavItem to="/pricing" label="Narxlar" onClick={() => setMobileMenuOpen(false)} />
                <MobileNavItem to="/blog" label="Blog" onClick={() => setMobileMenuOpen(false)} />
                <div className="h-px bg-foreground/5 my-1" />
                <MobileNavItem to="/auth" label={pt("sign_in", "Kirish")} onClick={() => setMobileMenuOpen(false)} />
              </>
            )}
          </div>
        </motion.div>
      </motion.header>
    </>
  );
}

function NavItem({ to, label, prefetchOnHover }: { to: string; label: string; prefetchOnHover: (path: string) => Record<string, () => void> }) {
  return (
    <Link to={to} {...prefetchOnHover(to)}>
      <button className="h-9 px-3.5 rounded-full text-xs font-semibold uppercase tracking-wide text-foreground/60 hover:text-foreground hover:bg-foreground/5 transition-all duration-200">
        {label}
      </button>
    </Link>
  );
}

function MobileNavItem({ to, label, icon, onClick }: { to: string; label: string; icon?: React.ReactNode; onClick: () => void }) {
  return (
    <Link to={to} onClick={onClick}>
      <div className="flex items-center gap-3 h-11 px-4 rounded-xl text-sm font-medium text-foreground/80 hover:text-foreground hover:bg-foreground/5 transition-colors">
        {icon}
        {label}
      </div>
    </Link>
  );
}
