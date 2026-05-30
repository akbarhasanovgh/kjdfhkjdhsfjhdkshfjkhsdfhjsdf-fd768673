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
import { isExplicitName, isReasonableName } from "@/lib/profanityFilter";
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
  const [confirmedAge, setConfirmedAge] = useState(false);
  const [otpStep, setOtpStep] = useState(false);
  const [otpCode, setOtpCode] = useState("");

  const authSchema = z.object({
    email: z.string().email(t("auth.invalidEmail")),
    password: z.string().min(6, t("auth.passwordMinLength")),
    fullName: z
      .string()
      .min(2, t("auth.requiredField"))
      .max(60, "Ism juda uzun")
      .refine((v) => isReasonableName(v), {
        message: "Iltimos, haqiqiy ism kiriting",
      })
      .refine((v) => !isExplicitName(v), {
        message: "Bu ism nomaqbul so'zlarni o'z ichiga oladi. Iltimos, boshqa ism kiriting.",
      })
      .optional(),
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

        if (!confirmedAge) {
          toast.error("Yoshingizni tasdiqlang: 18+ yoki ota-onangiz roziligi bilan 13–17 yosh");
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
        try { sessionStorage.setItem("edupath_just_signed_up", "1"); } catch { /* noop */ }
        navigate("/hello", { replace: true });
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
      try { sessionStorage.setItem("edupath_just_signed_up", "1"); } catch { /* noop */ }
      navigate("/hello", { replace: true });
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
    <div className="relative min-h-screen flex items-center justify-center bg-background overflow-hidden px-4 py-10 sm:py-16">
      {/* Ambient background */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse 65% 50% at 50% 0%, hsl(var(--primary) / 0.10), transparent 70%), radial-gradient(ellipse 50% 40% at 50% 100%, hsl(var(--primary) / 0.06), transparent 70%)",
        }}
      />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-[0.025]"
        style={{
          backgroundImage:
            "radial-gradient(circle at 1px 1px, hsl(var(--foreground)) 1px, transparent 0)",
          backgroundSize: "28px 28px",
        }}
      />

      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
        className="relative w-full max-w-md"
      >
        {/* Back link */}
        {otpStep ? (
          <button
            type="button"
            onClick={() => { setOtpStep(false); setOtpCode(""); }}
            className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors mb-5"
          >
            <ArrowLeft className="w-4 h-4" />
            {t("common.back")}
          </button>
        ) : (
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors mb-5"
          >
            <ArrowLeft className="w-4 h-4" />
            {t("common.back")}
          </Link>
        )}

        {/* Glass card */}
        <div className="relative rounded-[2rem] bg-card/70 backdrop-blur-xl border border-border/60 shadow-[0_20px_70px_-20px_hsl(var(--foreground)/0.18)] overflow-hidden">
          {/* Inner soft glow */}
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 opacity-60"
            style={{
              background:
                "radial-gradient(ellipse 80% 60% at 50% 0%, hsl(var(--primary) / 0.08), transparent 70%)",
            }}
          />

          <div className="relative p-7 sm:p-9">
            {/* Logo + heading */}
            <div className="flex flex-col items-center text-center mb-7">
              <Link to="/" className="inline-flex items-center justify-center mb-5">
                <img src={edupathLogo} alt="EduPath" className="w-12 h-12 object-contain dark:invert" />
              </Link>

              {otpStep ? (
                <>
                  <div className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 ring-1 ring-primary/20 text-primary px-3 py-1 text-[11px] font-medium uppercase tracking-wider mb-3">
                    <ShieldCheck className="w-3 h-3" />
                    {t("auth.verifyEmail")}
                  </div>
                  <h1 className="text-headline text-foreground">
                    {t("auth.verifyEmail")}
                  </h1>
                  <p className="mt-2 text-sm text-muted-foreground max-w-xs">
                    {t("auth.codeSent")}{" "}
                    <span className="font-medium text-foreground">{email}</span>
                  </p>
                </>
              ) : (
                <>
                  <h1 className="text-headline text-foreground">
                    {isSignUp ? t("auth.createAccount") : t("auth.welcomeBack")}
                  </h1>
                  <p className="mt-2 text-sm text-muted-foreground max-w-xs">
                    {isSignUp ? t("auth.startJourney") : t("auth.signInToContinue")}
                  </p>
                </>
              )}
            </div>

            {otpStep ? (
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

                <Button
                  size="lg"
                  className="w-full h-12 rounded-full bg-foreground text-background hover:opacity-90 font-medium text-sm shadow-md"
                  disabled={loading || otpCode.length !== 6}
                  onClick={handleVerifyOtp}
                >
                  {loading && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                  {t("auth.verifyAndCreate")}
                </Button>

                <p className="text-center text-sm text-muted-foreground">
                  {t("auth.didntReceive")}{" "}
                  <button
                    type="button"
                    onClick={handleResendCode}
                    disabled={loading}
                    className="text-primary hover:underline font-medium"
                  >
                    {t("auth.resend")}
                  </button>
                </p>
              </div>
            ) : (
              <>
                <form onSubmit={handleSubmit} className="space-y-4">
                  {isSignUp && (
                    <div className="space-y-1.5">
                      <Label htmlFor="fullName" className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                        {t("auth.fullName")}
                      </Label>
                      <div className="relative">
                        <User className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground/70" />
                        <Input
                          id="fullName"
                          placeholder="Ism Familiya"
                          value={fullName}
                          onChange={(e) => setFullName(e.target.value)}
                          className="h-12 pl-11 rounded-2xl bg-background/60 border-border/60 focus-visible:ring-1 focus-visible:ring-primary/40 focus-visible:border-primary/40 transition-colors"
                          required
                        />
                      </div>
                    </div>
                  )}

                  <div className="space-y-1.5">
                    <Label htmlFor="email" className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                      {t("auth.email")}
                    </Label>
                    <div className="relative">
                      <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground/70" />
                      <Input
                        id="email"
                        type="email"
                        placeholder="sizning@email.com"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="h-12 pl-11 rounded-2xl bg-background/60 border-border/60 focus-visible:ring-1 focus-visible:ring-primary/40 focus-visible:border-primary/40 transition-colors"
                        required
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="password" className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                      {t("auth.password")}
                    </Label>
                    <div className="relative">
                      <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground/70" />
                      <Input
                        id="password"
                        type="password"
                        placeholder="••••••••"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="h-12 pl-11 rounded-2xl bg-background/60 border-border/60 focus-visible:ring-1 focus-visible:ring-primary/40 focus-visible:border-primary/40 transition-colors"
                        required
                      />
                    </div>
                  </div>

                  {isSignUp && (
                    <div className="space-y-3 pt-1">
                      <label htmlFor="terms" className="flex items-start gap-3 cursor-pointer">
                        <Checkbox
                          id="terms"
                          checked={agreedToTerms}
                          onCheckedChange={(checked) => setAgreedToTerms(checked as boolean)}
                          className="mt-0.5 rounded-md border-border/80 data-[state=checked]:bg-foreground data-[state=checked]:border-foreground data-[state=checked]:text-background"
                        />
                        <span className="text-xs text-muted-foreground leading-relaxed">
                          {t("auth.agreeToTerms").split(t("auth.privacyPolicy"))[0]}
                          <Link to="/privacy-policy" className="text-foreground hover:text-primary font-medium underline-offset-2 hover:underline">
                            {t("auth.privacyPolicy")}
                          </Link>{" "}
                          {t("common.and")}{" "}
                          <Link to="/terms-of-service" className="text-foreground hover:text-primary font-medium underline-offset-2 hover:underline">
                            {t("auth.termsOfService")}
                          </Link>
                        </span>
                      </label>

                      <label htmlFor="age" className="flex items-start gap-3 cursor-pointer">
                        <Checkbox
                          id="age"
                          checked={confirmedAge}
                          onCheckedChange={(checked) => setConfirmedAge(checked as boolean)}
                          className="mt-0.5 rounded-md border-border/80 data-[state=checked]:bg-foreground data-[state=checked]:border-foreground data-[state=checked]:text-background"
                        />
                        <span className="text-xs text-muted-foreground leading-relaxed">
                          Men <strong className="text-foreground">18 yoshdan oshganman</strong>, yoki <strong className="text-foreground">13–17 yoshdaman va ota-onam/vasiyim platformadan foydalanishimga rozi</strong>. 13 yoshdan kichik foydalanuvchilar uchun ro'yxatdan o'tish taqiqlanadi.
                        </span>
                      </label>
                    </div>
                  )}

                  <Button
                    type="submit"
                    size="lg"
                    className="w-full h-12 rounded-full bg-foreground text-background hover:opacity-90 font-medium text-sm shadow-md mt-2"
                    disabled={loading || (isSignUp && (!agreedToTerms || !confirmedAge))}
                  >
                    {loading && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                    {isSignUp ? t("auth.signUp") : t("auth.signIn")}
                  </Button>
                </form>

                {/* Divider */}
                <div className="flex items-center gap-3 my-6">
                  <div className="flex-1 h-px bg-border/60" />
                  <span className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
                    {t("common.or") || "yoki"}
                  </span>
                  <div className="flex-1 h-px bg-border/60" />
                </div>

                {/* Telegram login */}
                <div className="flex justify-center">
                  <TelegramLoginButton
                    referralCode={referralCode || undefined}
                    disabled={isSignUp && (!agreedToTerms || !confirmedAge)}
                    disabledReason={
                      !agreedToTerms
                        ? t("auth.agreeRequired")
                        : "Yoshingizni tasdiqlang: 18+ yoki ota-onangiz roziligi bilan 13–17 yosh"
                    }
                  />
                </div>

                {/* Mode toggle */}
                <p className="text-center text-sm text-muted-foreground mt-7">
                  {isSignUp ? t("auth.haveAccount") : t("auth.noAccount")}{" "}
                  <button
                    type="button"
                    onClick={() => setIsSignUp(!isSignUp)}
                    className="text-foreground hover:text-primary font-medium underline-offset-2 hover:underline"
                  >
                    {isSignUp ? t("auth.signIn") : t("auth.signUp")}
                  </button>
                </p>
              </>
            )}
          </div>
        </div>

        {/* Trust footer */}
        <p className="text-center text-[11px] text-muted-foreground/70 mt-5 inline-flex items-center justify-center gap-1.5 w-full">
          <ShieldCheck className="w-3 h-3" />
          Ma'lumotlaringiz xavfsiz va shifrlangan
        </p>
      </motion.div>
    </div>
  );
}
