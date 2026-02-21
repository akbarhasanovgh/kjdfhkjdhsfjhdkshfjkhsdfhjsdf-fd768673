import { Link } from "react-router-dom";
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
      {/* Spacer */}
      <div className="h-[4.5rem]" />

      <motion.header
        initial={{ y: -20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
        className={cn(
          "fixed z-50 transition-all duration-500 ease-out",
          "left-1/2 -translate-x-1/2",
          "w-[calc(100%-2rem)] max-w-4xl",
          isSticky ? "top-3" : "top-4"
        )}
      >
        <div
          className={cn(
            "rounded-full border transition-all duration-500",
            "backdrop-blur-xl",
            isSticky
              ? "bg-card/80 border-border/60 shadow-md"
              : "bg-card/60 border-border/40 shadow-sm"
          )}
        >
          <div className="px-3 sm:px-5 h-12 sm:h-13 flex items-center justify-between gap-2">
            {/* Logo */}
            <Link to="/" className="flex items-center gap-2 group shrink-0">
              <motion.div
                whileHover={{ rotate: -5, scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-foreground flex items-center justify-center"
              >
                <GraduationCap className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-background" />
              </motion.div>
              <span className="font-bold text-sm tracking-tight hidden sm:inline text-foreground">
                EduPath
              </span>
            </Link>

            {/* Desktop Navigation - centered */}
            <nav className="hidden md:flex items-center gap-0.5 flex-1 justify-center">
              {user ? (
                <>
                  <NavItem to="/explore" label={pt("explore", "Tadqiqot")} prefetchOnHover={prefetchOnHover} />
                  <NavItem to="/learning" label="O'rganish" prefetchOnHover={prefetchOnHover} />
                  <NavItem to="/blog" label="Blog" prefetchOnHover={prefetchOnHover} />
                </>
              ) : (
                <>
                  <NavItem to="/explore" label={pt("explore", "Tadqiqot")} prefetchOnHover={prefetchOnHover} />
                  <NavItem to="/learning" label="O'rganish" prefetchOnHover={prefetchOnHover} />
                  <NavItem to="/pricing" label="Narxlar" prefetchOnHover={prefetchOnHover} />
                </>
              )}
            </nav>

            {/* Desktop right actions */}
            <div className="hidden md:flex items-center gap-1 shrink-0">
              {user ? (
                <>
                  <Link to="/profile" {...prefetchOnHover("/profile")}>
                    <button className="h-8 w-8 rounded-full flex items-center justify-center text-foreground/50 hover:text-foreground hover:bg-foreground/5 transition-all duration-200">
                      <User className="w-4 h-4" />
                    </button>
                  </Link>
                  <button
                    onClick={signOut}
                    className="h-8 w-8 rounded-full flex items-center justify-center text-foreground/50 hover:text-destructive hover:bg-destructive/5 transition-all duration-200"
                  >
                    <LogOut className="w-4 h-4" />
                  </button>
                </>
              ) : (
                <>
                  <Link to="/auth">
                    <button className="h-8 px-3 rounded-full text-xs font-medium text-foreground/60 hover:text-foreground transition-colors">
                      {pt("sign_in", "Kirish")}
                    </button>
                  </Link>
                  <Link to="/auth?mode=signup">
                    <motion.button
                      whileTap={{ scale: 0.97 }}
                      className="h-8 px-4 rounded-full bg-foreground text-background text-xs font-semibold hover:bg-foreground/90 transition-colors"
                    >
                      {pt("get_started", "Boshlash")}
                    </motion.button>
                  </Link>
                </>
              )}
            </div>

            {/* Mobile right */}
            <div className="flex md:hidden items-center gap-0.5 shrink-0">
              {!user && (
                <Link to="/auth?mode=signup">
                  <motion.button
                    whileTap={{ scale: 0.97 }}
                    className="h-7 px-3 rounded-full bg-foreground text-background text-[10px] font-semibold"
                  >
                    {pt("get_started", "Boshlash")}
                  </motion.button>
                </Link>
              )}
              <button
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                className="h-8 w-8 rounded-full flex items-center justify-center text-foreground/60 hover:text-foreground hover:bg-foreground/5 transition-all"
              >
                {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
              </button>
            </div>
          </div>
        </div>

        {/* Mobile dropdown */}
        <motion.div
          initial={false}
          animate={mobileMenuOpen ? { opacity: 1, y: 0, scale: 1 } : { opacity: 0, y: -8, scale: 0.97 }}
          transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
          className={cn(
            "md:hidden mt-2 rounded-2xl border backdrop-blur-xl overflow-hidden",
            "bg-card/90 border-border/50 shadow-lg",
            !mobileMenuOpen && "pointer-events-none"
          )}
        >
          <div className="p-2 flex flex-col gap-0.5">
            {user ? (
              <>
                <MobileNavItem to="/explore" label={pt("explore", "Tadqiqot")} icon={<Compass className="w-4 h-4" />} onClick={() => setMobileMenuOpen(false)} />
                <MobileNavItem to="/learning" label="O'rganish" icon={<GraduationCap className="w-4 h-4" />} onClick={() => setMobileMenuOpen(false)} />
                <MobileNavItem to="/blog" label="Blog" onClick={() => setMobileMenuOpen(false)} />
                <MobileNavItem to="/profile" label="Profil" icon={<User className="w-4 h-4" />} onClick={() => setMobileMenuOpen(false)} />
                <div className="h-px bg-border/30 my-0.5 mx-3" />
                <button
                  onClick={() => { signOut(); setMobileMenuOpen(false); }}
                  className="flex items-center gap-3 h-10 px-4 rounded-xl text-sm font-medium text-destructive/70 hover:text-destructive hover:bg-destructive/5 transition-colors"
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
                <div className="h-px bg-border/30 my-0.5 mx-3" />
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
      <button className="h-8 px-3 rounded-full text-xs font-medium text-foreground/55 hover:text-foreground hover:bg-foreground/5 transition-all duration-200">
        {label}
      </button>
    </Link>
  );
}

function MobileNavItem({ to, label, icon, onClick }: { to: string; label: string; icon?: React.ReactNode; onClick: () => void }) {
  return (
    <Link to={to} onClick={onClick}>
      <div className="flex items-center gap-3 h-10 px-4 rounded-xl text-sm font-medium text-foreground/70 hover:text-foreground hover:bg-foreground/5 transition-colors">
        {icon}
        {label}
      </div>
    </Link>
  );
}
