import { useState } from "react";
import { useNavigate, useSearchParams, Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { motion } from "framer-motion";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { toast } from "sonner";
import { GraduationCap, Loader2, Mail, Lock, User, ArrowLeft } from "lucide-react";
import { z } from "zod";
import { cn } from "@/lib/utils";

export default function AuthPage() {
  const { t } = useTranslation();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [isSignUp, setIsSignUp] = useState(searchParams.get("mode") === "signup");
  const [loading, setLoading] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [agreedToTerms, setAgreedToTerms] = useState(false);

  const authSchema = z.object({
    email: z.string().email(t("auth.invalidEmail")),
    password: z.string().min(6, t("auth.passwordMinLength")),
    fullName: z.string().min(2, t("auth.requiredField")).optional(),
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const validation = authSchema.safeParse({
        email,
        password,
        fullName: isSignUp ? fullName : undefined,
      });

      if (!validation.success) {
        toast.error(validation.error.errors[0].message);
        setLoading(false);
        return;
      }

      if (isSignUp) {
        if (!agreedToTerms) {
          toast.error("Please agree to the Privacy Policy and Terms of Service");
          setLoading(false);
          return;
        }

        const { error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            emailRedirectTo: `${window.location.origin}/`,
            data: {
              full_name: fullName,
            },
          },
        });
        
        if (error) {
          if (error.message.includes("already registered")) {
            toast.error("This email is already registered. Please sign in.");
          } else {
            toast.error(error.message);
          }
          return;
        }
        
        toast.success("Account created! Redirecting...");
        navigate("/onboarding");
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email,
          password,
        });
        
        if (error) {
          toast.error("Invalid email or password");
          return;
        }
        
        toast.success("Welcome back!");
        navigate("/dashboard");
      }
    } catch (err) {
      toast.error("An unexpected error occurred");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex bg-background">
      {/* Left Panel - Decorative */}
      <div className="hidden lg:flex lg:w-1/2 relative bg-foreground overflow-hidden">
        {/* Gradient Orbs */}
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-accent/30 rounded-full blur-3xl" />
        <div className="absolute bottom-1/4 right-1/4 w-80 h-80 bg-purple-500/20 rounded-full blur-3xl" />
        
        {/* Content */}
        <div className="relative z-10 flex flex-col justify-center p-16 text-background">
          <div className="max-w-md">
            <div className="w-14 h-14 rounded-2xl bg-background/10 flex items-center justify-center mb-8">
              <GraduationCap className="w-8 h-8 text-background" />
            </div>
            <h1 className="text-4xl font-bold tracking-tight mb-4">
              Your journey to the perfect university starts here.
            </h1>
            <p className="text-background/70 text-lg leading-relaxed">
              Join thousands of students who are already on their path to success with EduPath's AI-powered guidance.
            </p>
          </div>
        </div>
      </div>

      {/* Right Panel - Form */}
      <div className="flex-1 flex items-center justify-center px-6 py-12">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
          className="w-full max-w-md"
        >
          {/* Back Link */}
          <Link 
            to="/" 
            className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors mb-8"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to home
          </Link>

          {/* Header */}
          <div className="mb-8">
            <div className="lg:hidden w-12 h-12 rounded-2xl bg-foreground flex items-center justify-center mb-6">
              <GraduationCap className="w-6 h-6 text-background" />
            </div>
            <h1 className="text-3xl font-bold tracking-tight mb-2">
              {isSignUp ? t("auth.createAccount") : t("auth.welcomeBack")}
            </h1>
            <p className="text-muted-foreground">
              {isSignUp
                ? t("auth.startJourney")
                : t("auth.signInToContinue")}
            </p>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-5">
            {isSignUp && (
              <div className="space-y-2">
                <Label htmlFor="fullName" className="text-sm font-medium">
                  {t("auth.fullName")}
                </Label>
                <div className="relative">
                  <User className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                  <Input
                    id="fullName"
                    placeholder="John Doe"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className={cn(
                      "pl-12 h-12 text-base",
                      "border-border/50 bg-secondary/30",
                      "focus:bg-background focus:border-foreground",
                      "rounded-xl",
                      "transition-all duration-200"
                    )}
                    required
                  />
                </div>
              </div>
            )}

            <div className="space-y-2">
              <Label htmlFor="email" className="text-sm font-medium">
                {t("auth.email")}
              </Label>
              <div className="relative">
                <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                <Input
                  id="email"
                  type="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className={cn(
                    "pl-12 h-12 text-base",
                    "border-border/50 bg-secondary/30",
                    "focus:bg-background focus:border-foreground",
                    "rounded-xl",
                    "transition-all duration-200"
                  )}
                  required
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="password" className="text-sm font-medium">
                {t("auth.password")}
              </Label>
              <div className="relative">
                <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                <Input
                  id="password"
                  type="password"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className={cn(
                    "pl-12 h-12 text-base",
                    "border-border/50 bg-secondary/30",
                    "focus:bg-background focus:border-foreground",
                    "rounded-xl",
                    "transition-all duration-200"
                  )}
                  required
                />
              </div>
            </div>

            {isSignUp && (
              <div className="flex items-start space-x-3 pt-1">
                <Checkbox
                  id="terms"
                  checked={agreedToTerms}
                  onCheckedChange={(checked) => setAgreedToTerms(checked as boolean)}
                  className="mt-1 rounded-md"
                />
                <Label htmlFor="terms" className="text-sm text-muted-foreground leading-relaxed cursor-pointer">
                  I agree to the{" "}
                  <Link to="/privacy-policy" className="text-foreground hover:underline font-medium">
                    Privacy Policy
                  </Link>{" "}
                  and{" "}
                  <Link to="/terms-of-service" className="text-foreground hover:underline font-medium">
                    Terms of Service
                  </Link>
                </Label>
              </div>
            )}

            <motion.div
              whileHover={{ scale: 1.01 }}
              whileTap={{ scale: 0.99 }}
            >
              <Button 
                type="submit" 
                className={cn(
                  "w-full h-12 text-base font-medium",
                  "bg-foreground text-background",
                  "hover:bg-foreground/90",
                  "shadow-lg shadow-foreground/10",
                  "rounded-xl",
                  "transition-all duration-200"
                )}
                disabled={loading || (isSignUp && !agreedToTerms)}
              >
                {loading && <Loader2 className="w-5 h-5 mr-2 animate-spin" />}
                {isSignUp ? t("auth.signUp") : t("auth.signIn")}
              </Button>
            </motion.div>
          </form>

          {/* Toggle */}
          <p className="text-center text-sm text-muted-foreground mt-8">
            {isSignUp ? t("auth.haveAccount") : t("auth.noAccount")}{" "}
            <button
              type="button"
              onClick={() => setIsSignUp(!isSignUp)}
              className="text-foreground hover:underline font-medium"
            >
              {isSignUp ? t("auth.signIn") : t("auth.signUp")}
            </button>
          </p>
        </motion.div>
      </div>
    </div>
  );
}