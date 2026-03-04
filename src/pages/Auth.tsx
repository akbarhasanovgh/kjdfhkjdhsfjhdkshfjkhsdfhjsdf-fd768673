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
import { GraduationCap, Loader2, Mail, Lock, User, ArrowLeft, ShieldCheck, Sparkles, BookOpen, Target } from "lucide-react";
import { z } from "zod";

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

        const checkRes = await supabase.functions.invoke("send-verification-email", {
          body: { action: "check-email", email },
        });
        if (checkRes.data?.exists) {
          toast.error(t("auth.alreadyRegistered"));
          setLoading(false);
          return;
        }

        await sendVerificationCode(email);
        toast.success(t("auth.codeSentSuccess"));
        setOtpStep(true);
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

      const { error } = await supabase.auth.signUp({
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

  const features = [
    { icon: Sparkles, label: "AI-powered learning" },
    { icon: BookOpen, label: "SAT & IELTS prep" },
    { icon: Target, label: "University matching" },
  ];

  return (
    <div className="min-h-screen flex bg-background">
      {/* Left Panel - Bold Black & Orange */}
      <div className="hidden lg:flex lg:w-1/2 relative bg-foreground overflow-hidden">
        {/* Geometric accent blocks */}
        <div className="absolute top-0 right-0 w-48 h-48 bg-accent" />
        <div className="absolute bottom-0 left-0 w-64 h-64 bg-accent opacity-80" />
        
        {/* Grid pattern overlay */}
        <div className="absolute inset-0 opacity-[0.06]" style={{
          backgroundImage: 'linear-gradient(to right, white 1px, transparent 1px), linear-gradient(to bottom, white 1px, transparent 1px)',
          backgroundSize: '60px 60px'
        }} />

        {/* Decorative circle */}
        <motion.div
          initial={{ scale: 0, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 0.8, delay: 0.3, ease: [0.22, 1, 0.36, 1] }}
          className="absolute top-1/3 right-16 w-32 h-32 rounded-full border-4 border-accent"
        />
        
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ duration: 0.5, delay: 0.6 }}
          className="absolute top-20 left-20 w-6 h-6 rounded-full bg-accent"
        />

        {/* Content */}
        <div className="relative z-10 flex flex-col justify-between p-16 h-full">
          {/* Logo */}
          <div>
            <div className="w-14 h-14 bg-accent flex items-center justify-center">
              <GraduationCap className="w-7 h-7 text-accent-foreground" />
            </div>
          </div>

          {/* Main text */}
          <div className="max-w-md">
            <h1 className="text-5xl font-black tracking-tight mb-6 uppercase text-background leading-[1.05]">
              {t("auth.journeyStarts")}
            </h1>
            <p className="text-background/60 text-lg leading-relaxed mb-10">
              {t("auth.joinStudents")}
            </p>

            {/* Feature pills */}
            <div className="flex flex-col gap-3">
              {features.map((f, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.4 + i * 0.15 }}
                  className="flex items-center gap-3"
                >
                  <div className="w-10 h-10 bg-accent flex items-center justify-center flex-shrink-0">
                    <f.icon className="w-5 h-5 text-accent-foreground" />
                  </div>
                  <span className="text-background/80 text-sm font-bold uppercase tracking-wide">
                    {f.label}
                  </span>
                </motion.div>
              ))}
            </div>
          </div>

          {/* Bottom text */}
          <p className="text-background/30 text-xs uppercase tracking-widest">
            EduPath © 2024
          </p>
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
                  <GraduationCap className="w-7 h-7 text-accent-foreground" />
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
                        placeholder="John Doe"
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
                      placeholder="you@example.com"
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

              <div className="mt-10 pt-6 border-t-2 border-border">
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
