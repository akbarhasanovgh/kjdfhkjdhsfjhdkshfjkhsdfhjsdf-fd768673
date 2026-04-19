import { useState } from "react";
import { useNavigate, useSearchParams, Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { motion } from "framer-motion";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";
import { toast } from "sonner";
import { Loader2, Mail, Lock, User, ArrowLeft, ShieldCheck } from "lucide-react";
import { z } from "zod";
import { isAllowedEmailDomain } from "@/lib/emailAllowlist";
import edupathLogo from "@/assets/edupath-logo.png";
import { TelegramLoginButton } from "@/components/auth/TelegramLoginButton";

export default function AuthPage() {
  const { t } = useTranslation();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [isSignUp, setIsSignUp] = useState(searchParams.get("mode") === "signup");
  const referralCode = searchParams.get("ref") || "";
  const [loading, setLoading] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [agreedToTerms, setAgreedToTerms] = useState(false);
  const [otpStep, setOtpStep] = useState(false);
  const [otpCode, setOtpCode] = useState("");

  const authSchema = z.object({
    email: z.string().email(t("auth.invalidEmail")),
    password: z.string().min(6, t("auth.passwordMinLength")),
    fullName: z.string().min(2, t("auth.requiredField")).optional(),
  });

  const sendVerificationCode = async (targetEmail: string) => {
    const res = await supabase.functions.invoke("send-verification-email", {
      body: { action: "send", email: targetEmail },
    });
    if (res.error) throw new Error("Failed to send verification code");
    return res.data;
  };

  const verifyCode = async (targetEmail: string, code: string) => {
    const res = await supabase.functions.invoke("send-verification-email", {
      body: { action: "verify", email: targetEmail, code },
    });
    if (res.error || !res.data?.success) {
      throw new Error(res.data?.error || "Invalid or expired code");
    }
    return res.data;
  };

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
          toast.error(t("auth.agreeRequired"));
          setLoading(false);
          return;
        }

        if (!isAllowedEmailDomain(email)) {
          toast.error("Faqat mashhur email provayderlar qabul qilinadi (Gmail, Outlook, Yahoo, Mail.ru, Yandex va boshqalar). Iltimos, shaxsiy email manzilingizni kiriting.", {
            duration: 6000,
          });
          setLoading(false);
          return;
        }

        // Email verification temporarily disabled — sign up directly.
        // Allowlist filter above still applies.
        const { error, data: signUpData } = await supabase.auth.signUp({
          email,
          password,
          options: {
            emailRedirectTo: `${window.location.origin}/`,
            data: { full_name: fullName },
          },
        });

        if (error) {
          if (error.message.includes("already registered") || error.message.toLowerCase().includes("already")) {
            toast.error(t("auth.alreadyRegistered"));
          } else {
            toast.error(error.message);
          }
          setLoading(false);
          return;
        }

        // Process referral if code exists
        if (referralCode && signUpData?.user?.id) {
          try {
            await supabase.rpc("process_referral", {
              referral_code_input: referralCode,
              new_user_id: signUpData.user.id,
            });
          } catch {
            // Referral processing failure shouldn't block signup
          }
        }

        toast.success(t("auth.accountCreated"));
        navigate("/onboarding");
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email,
          password,
        });
        
        if (error) {
          toast.error(t("auth.invalidCredentials"));
          return;
        }
        
        toast.success(t("auth.welcomeBackShort"));
        navigate("/dashboard");
      }
    } catch (err) {
      toast.error(t("auth.unexpectedError"));
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async () => {
    if (otpCode.length !== 6) return;
    setLoading(true);

    try {
      await verifyCode(email, otpCode);

      const { error, data: signUpData } = await supabase.auth.signUp({
        email,
        password,
        options: {
          emailRedirectTo: `${window.location.origin}/`,
          data: { full_name: fullName },
        },
      });

      if (error) {
        if (error.message.includes("already registered")) {
          toast.error(t("auth.alreadyRegistered"));
        } else {
          toast.error(error.message);
        }
        return;
      }

      // Process referral if code exists
      if (referralCode && signUpData?.user?.id) {
        try {
          await supabase.rpc("process_referral", {
            referral_code_input: referralCode,
            new_user_id: signUpData.user.id,
          });
        } catch {
          // Referral processing failure shouldn't block signup
        }
      }

      toast.success(t("auth.accountCreated"));
      navigate("/onboarding");
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Invalid or expired code";
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  const handleResendCode = async () => {
    setLoading(true);
    try {
      await sendVerificationCode(email);
      toast.success(t("auth.newCodeSent"));
    } catch {
      toast.error(t("auth.resendFailed"));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex bg-background">
      {/* Left Panel - Colorful Abstract Illustration */}
      <div className="hidden lg:flex lg:w-1/2 relative bg-[hsl(25,95%,53%)] overflow-hidden">
        {/* Colorful geometric blocks - overlapping to avoid gaps */}
        <div className="absolute top-0 left-0 w-full h-[34%] bg-[hsl(25,95%,53%)]" />
        <div className="absolute top-[33%] left-0 w-[51%] h-[34%] bg-[hsl(350,80%,60%)]" />
        <div className="absolute top-[33%] right-0 w-[51%] h-[34%] bg-[hsl(210,85%,55%)]" />
        <div className="absolute bottom-0 left-0 w-[67%] h-[34%] bg-[hsl(45,95%,60%)]" />
        <div className="absolute bottom-0 right-0 w-[34%] h-[34%] bg-[hsl(160,70%,45%)]" />

        {/* Floating shapes */}
        <motion.div
          initial={{ scale: 0, opacity: 0 }}
          animate={{ scale: 1, opacity: 0.9 }}
          transition={{ duration: 0.8, delay: 0.2, ease: [0.22, 1, 0.36, 1] }}
          className="absolute top-[15%] right-[15%] w-40 h-40 rounded-full bg-[hsl(280,70%,60%)] mix-blend-multiply"
        />
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ duration: 0.6, delay: 0.4 }}
          className="absolute bottom-[20%] left-[10%] w-28 h-28 rounded-full border-[6px] border-white/40"
        />
        <motion.div
          initial={{ scale: 0, rotate: -45 }}
          animate={{ scale: 1, rotate: 0 }}
          transition={{ duration: 0.7, delay: 0.5 }}
          className="absolute top-[55%] right-[25%] w-20 h-20 bg-white/20"
        />
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 0.15 }}
          transition={{ duration: 1, delay: 0.3 }}
          className="absolute top-[40%] left-[30%] w-16 h-16 rounded-full bg-white"
        />

        {/* Grid overlay */}
        <div className="absolute inset-0 opacity-[0.05]" style={{
          backgroundImage: 'linear-gradient(to right, white 1px, transparent 1px), linear-gradient(to bottom, white 1px, transparent 1px)',
          backgroundSize: '50px 50px'
        }} />

        {/* Center: Logo */}
        <div className="absolute inset-0 z-10 flex flex-col items-center justify-center">
          <motion.div
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.8, delay: 0.3, ease: [0.22, 1, 0.36, 1] }}
            className="bg-white p-6 shadow-2xl"
          >
            <img src={edupathLogo} alt="EduPath" className="w-24 h-24 object-contain" />
          </motion.div>
        </div>

        {/* Bottom: EduPath 2026 */}
        <div className="absolute bottom-8 left-0 right-0 z-10 flex justify-center">
          <span className="text-white/50 text-xs uppercase tracking-[0.3em] font-bold">
            EduPath © 2026
          </span>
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
          {otpStep ? (
            <button
              type="button"
              onClick={() => { setOtpStep(false); setOtpCode(""); }}
              className="inline-flex items-center gap-2 text-sm font-bold uppercase tracking-wide text-muted-foreground hover:text-foreground transition-colors mb-8"
            >
              <ArrowLeft className="w-4 h-4" />
              {t("common.back")}
            </button>
          ) : (
            <Link 
              to="/" 
              className="inline-flex items-center gap-2 text-sm font-bold uppercase tracking-wide text-muted-foreground hover:text-foreground transition-colors mb-8"
            >
              <ArrowLeft className="w-4 h-4" />
              {t("common.back")}
            </Link>
          )}

          {otpStep ? (
            <div>
              <div className="mb-10">
                <div className="w-14 h-14 bg-accent flex items-center justify-center mb-6">
                  <ShieldCheck className="w-7 h-7 text-accent-foreground" />
                </div>
                <h1 className="text-3xl sm:text-4xl font-black tracking-tight mb-3 uppercase">
                  {t("auth.verifyEmail")}
                </h1>
                <p className="text-muted-foreground">
                  {t("auth.codeSent")} <span className="font-bold text-foreground">{email}</span>
                </p>
              </div>

              <div className="space-y-6">
                <div className="flex justify-center">
                  <InputOTP maxLength={6} value={otpCode} onChange={setOtpCode}>
                    <InputOTPGroup>
                      <InputOTPSlot index={0} />
                      <InputOTPSlot index={1} />
                      <InputOTPSlot index={2} />
                      <InputOTPSlot index={3} />
                      <InputOTPSlot index={4} />
                      <InputOTPSlot index={5} />
                    </InputOTPGroup>
                  </InputOTP>
                </div>

                <motion.div whileTap={{ scale: 0.98 }}>
                  <Button
                    size="lg"
                    className="w-full bg-accent hover:bg-accent/90 text-accent-foreground"
                    disabled={loading || otpCode.length !== 6}
                    onClick={handleVerifyOtp}
                  >
                    {loading && <Loader2 className="w-5 h-5 mr-2 animate-spin" />}
                    {t("auth.verifyAndCreate")}
                  </Button>
                </motion.div>

                <p className="text-center text-sm text-muted-foreground">
                  {t("auth.didntReceive")}{" "}
                  <button
                    type="button"
                    onClick={handleResendCode}
                    disabled={loading}
                    className="text-accent hover:underline font-bold"
                  >
                    {t("auth.resend")}
                  </button>
                </p>
              </div>
            </div>
          ) : (
            <div>
              <div className="mb-10">
                {/* Mobile logo */}
                <div className="lg:hidden w-14 h-14 bg-accent flex items-center justify-center mb-6">
                  <img src={edupathLogo} alt="EduPath" className="w-8 h-8 object-contain invert" />
                </div>
                <h1 className="text-3xl sm:text-4xl font-black tracking-tight mb-3 uppercase">
                  {isSignUp ? t("auth.createAccount") : t("auth.welcomeBack")}
                </h1>
                <p className="text-muted-foreground">
                  {isSignUp
                    ? t("auth.startJourney")
                    : t("auth.signInToContinue")}
                </p>
              </div>

              <form onSubmit={handleSubmit} className="space-y-5">
                {isSignUp && (
                  <div className="space-y-2">
                    <Label htmlFor="fullName" className="text-sm font-bold uppercase tracking-wide">
                      {t("auth.fullName")}
                    </Label>
                    <div className="relative">
                      <User className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                      <Input
                        id="fullName"
                        placeholder="Ism Familiya"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        className="pl-12 focus-visible:ring-accent"
                        required
                      />
                    </div>
                  </div>
                )}

                <div className="space-y-2">
                  <Label htmlFor="email" className="text-sm font-bold uppercase tracking-wide">
                    {t("auth.email")}
                  </Label>
                  <div className="relative">
                    <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                    <Input
                      id="email"
                      type="email"
                      placeholder="sizning@email.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="pl-12 focus-visible:ring-accent"
                      required
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="password" className="text-sm font-bold uppercase tracking-wide">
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
                      className="pl-12 focus-visible:ring-accent"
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
                      className="mt-1 border-2 border-foreground data-[state=checked]:bg-accent data-[state=checked]:border-accent"
                    />
                    <Label htmlFor="terms" className="text-sm text-muted-foreground leading-relaxed cursor-pointer">
                      {t("auth.agreeToTerms").split(t("auth.privacyPolicy"))[0]}
                      <Link to="/privacy-policy" className="text-accent hover:underline font-bold">
                        {t("auth.privacyPolicy")}
                      </Link>{" "}
                      {t("common.and")}{" "}
                      <Link to="/terms-of-service" className="text-accent hover:underline font-bold">
                        {t("auth.termsOfService")}
                      </Link>
                    </Label>
                  </div>
                )}

                <motion.div whileTap={{ scale: 0.98 }} className="pt-2">
                  <Button 
                    type="submit" 
                    size="lg"
                    className="w-full bg-accent hover:bg-accent/90 text-accent-foreground font-black uppercase tracking-wide"
                    disabled={loading || (isSignUp && !agreedToTerms)}
                  >
                    {loading && <Loader2 className="w-5 h-5 mr-2 animate-spin" />}
                    {isSignUp ? t("auth.signUp") : t("auth.signIn")}
                  </Button>
                </motion.div>
              </form>

              {/* Telegram login — works for both Sign In and Sign Up */}
              <div className="mt-6 pt-6 border-t-2 border-border">
                <div className="flex items-center gap-3 mb-4">
                  <div className="flex-1 h-px bg-border" />
                  <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                    {t("common.or") || "yoki"}
                  </span>
                  <div className="flex-1 h-px bg-border" />
                </div>
                <TelegramLoginButton referralCode={referralCode || undefined} />
              </div>

              <div className="mt-8 pt-6 border-t-2 border-border">
                <p className="text-center text-sm text-muted-foreground">
                  {isSignUp ? t("auth.haveAccount") : t("auth.noAccount")}{" "}
                  <button
                    type="button"
                    onClick={() => setIsSignUp(!isSignUp)}
                    className="text-accent hover:underline font-bold uppercase"
                  >
                    {isSignUp ? t("auth.signIn") : t("auth.signUp")}
                  </button>
                </p>
              </div>
            </div>
          )}
        </motion.div>
      </div>
    </div>
  );
}
