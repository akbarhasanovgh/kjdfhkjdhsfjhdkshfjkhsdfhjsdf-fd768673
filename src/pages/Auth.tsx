import { useState, useEffect } from "react";
import { useNavigate, useSearchParams, Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { motion } from "framer-motion";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { toast } from "sonner";
import { GraduationCap, Loader2, Mail, Lock, User, Send, AlertTriangle } from "lucide-react";
import { z } from "zod";
import { generateFingerprint, storeFingerprint } from "@/lib/fingerprint";

export default function AuthPage() {
  const { t } = useTranslation();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [isSignUp, setIsSignUp] = useState(searchParams.get("mode") === "signup");
  const [loading, setLoading] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [telegramUsername, setTelegramUsername] = useState("");
  const [agreedToTerms, setAgreedToTerms] = useState(false);
  const [deviceFingerprint, setDeviceFingerprint] = useState<string>("");
  const [isSuspicious, setIsSuspicious] = useState(false);

  useEffect(() => {
    const initFingerprint = async () => {
      const fp = await generateFingerprint();
      setDeviceFingerprint(fp);
      storeFingerprint(fp);
    };
    initFingerprint();
  }, []);

  const authSchema = z.object({
    email: z.string().email(t("auth.invalidEmail")),
    password: z.string().min(6, t("auth.passwordMinLength")),
    fullName: z.string().min(2, t("auth.requiredField")).optional(),
    telegramUsername: z.string().optional(),
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const validation = authSchema.safeParse({
        email,
        password,
        fullName: isSignUp ? fullName : undefined,
        telegramUsername: isSignUp ? telegramUsername : undefined,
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

        if (deviceFingerprint) {
          const { data: abuseCheck } = await supabase.rpc("check_device_abuse", {
            fingerprint: deviceFingerprint,
            ip: ""
          });
          
          if (abuseCheck && abuseCheck[0]?.is_suspicious) {
            setIsSuspicious(true);
            toast.error("Multiple accounts detected from this device. Contact support if you need assistance.");
            setLoading(false);
            return;
          }
        }

        const { data: signUpData, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            emailRedirectTo: `${window.location.origin}/`,
            data: {
              full_name: fullName,
              telegram_username: telegramUsername,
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

        if (signUpData.user && deviceFingerprint) {
          await supabase.rpc("register_device_fingerprint", {
            target_user_id: signUpData.user.id,
            fingerprint: deviceFingerprint,
            ip: "",
            ua: navigator.userAgent
          });
        }
        
        toast.success("Account created! Redirecting...");
        navigate("/onboarding");
      } else {
        const { data: signInData, error } = await supabase.auth.signInWithPassword({
          email,
          password,
        });
        
        if (error) {
          toast.error("Invalid email or password");
          return;
        }

        if (signInData.user && deviceFingerprint) {
          await supabase.rpc("register_device_fingerprint", {
            target_user_id: signInData.user.id,
            fingerprint: deviceFingerprint,
            ip: "",
            ua: navigator.userAgent
          });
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
    <div className="min-h-screen flex items-center justify-center bg-background px-4">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="w-full max-w-md"
      >
        <div className="text-center mb-8">
          <div className="w-12 h-12 rounded-xl bg-primary flex items-center justify-center mx-auto mb-4">
            <GraduationCap className="w-7 h-7 text-primary-foreground" />
          </div>
          <h1 className="text-2xl font-semibold">
            {isSignUp ? t("auth.createAccount") : t("auth.welcomeBack")}
          </h1>
          <p className="text-muted-foreground mt-2">
            {isSignUp
              ? t("auth.startJourney")
              : t("auth.signInToContinue")}
          </p>
        </div>

        {isSuspicious && (
          <div className="mb-4 p-4 rounded-lg border border-amber-500/50 bg-amber-500/10">
            <div className="flex items-center gap-2 text-amber-600 dark:text-amber-400">
              <AlertTriangle className="h-5 w-5" />
              <span className="font-medium">Account limit reached</span>
            </div>
            <p className="text-sm text-muted-foreground mt-1">
              Multiple accounts have been created from this device. If you need assistance, please contact support.
            </p>
          </div>
        )}

        <div className="bg-card border border-border rounded-xl p-6 shadow-lg">
          <form onSubmit={handleSubmit} className="space-y-4">
            {isSignUp && (
              <>
                <div className="space-y-2">
                  <Label htmlFor="fullName">{t("auth.fullName")}</Label>
                  <div className="relative">
                    <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <Input
                      id="fullName"
                      placeholder={t("auth.fullName")}
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      className="pl-10 h-11 text-base"
                      required
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="telegram">{t("profile.telegram")}</Label>
                  <div className="relative">
                    <Send className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <Input
                      id="telegram"
                      placeholder="@username"
                      value={telegramUsername}
                      onChange={(e) => setTelegramUsername(e.target.value)}
                      className="pl-10 h-11 text-base"
                    />
                  </div>
                </div>
              </>
            )}

            <div className="space-y-2">
              <Label htmlFor="email">{t("auth.email")}</Label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  id="email"
                  type="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="pl-10 h-11 text-base"
                  required
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="password">{t("auth.password")}</Label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  id="password"
                  type="password"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="pl-10 h-11 text-base"
                  required
                />
              </div>
            </div>

            {isSignUp && (
              <div className="flex items-start space-x-3 pt-2">
                <Checkbox
                  id="terms"
                  checked={agreedToTerms}
                  onCheckedChange={(checked) => setAgreedToTerms(checked as boolean)}
                  className="mt-0.5"
                />
                <Label htmlFor="terms" className="text-sm text-muted-foreground leading-relaxed cursor-pointer">
                  I agree to the{" "}
                  <Link to="/privacy-policy" className="text-accent hover:underline font-medium">
                    Privacy Policy
                  </Link>{" "}
                  and{" "}
                  <Link to="/terms-of-service" className="text-accent hover:underline font-medium">
                    Terms of Service
                  </Link>
                </Label>
              </div>
            )}

            <Button 
              type="submit" 
              className="w-full h-11 text-base" 
              disabled={loading || (isSignUp && !agreedToTerms) || isSuspicious}
            >
              {loading && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              {isSignUp ? t("auth.signUp") : t("auth.signIn")}
            </Button>
          </form>

          <p className="text-center text-sm text-muted-foreground mt-6">
            {isSignUp ? t("auth.haveAccount") : t("auth.noAccount")}{" "}
            <button
              type="button"
              onClick={() => setIsSignUp(!isSignUp)}
              className="text-accent hover:underline font-medium"
            >
              {isSignUp ? t("auth.signIn") : t("auth.signUp")}
            </button>
          </p>
        </div>
      </motion.div>
    </div>
  );
}
