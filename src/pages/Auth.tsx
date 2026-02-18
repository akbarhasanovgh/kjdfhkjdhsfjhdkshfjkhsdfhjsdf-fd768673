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
import { GraduationCap, Loader2, Mail, Lock, User, ArrowLeft, ShieldCheck } from "lucide-react";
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

  return (
    <div className="min-h-screen flex bg-background">
      {/* Left Panel — Minimal illustration */}
      <div className="hidden lg:flex lg:w-1/2 relative bg-secondary overflow-hidden items-center justify-center">
        {/* Subtle grid */}
        <div className="absolute inset-0 bg-dots opacity-40" />
        
        {/* Floating shapes — very subtle */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 0.06, y: 0 }}
          transition={{ duration: 1.2 }}
          className="absolute top-1/4 left-1/4 w-64 h-64 rounded-full bg-accent"
        />
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 0.04, y: 0 }}
          transition={{ duration: 1.2, delay: 0.2 }}
          className="absolute bottom-1/3 right-1/4 w-48 h-48 rounded-3xl bg-foreground rotate-12"
        />

        <div className="relative z-10 max-w-md px-12">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.3 }}
          >
            <div className="w-12 h-12 rounded-xl bg-foreground flex items-center justify-center mb-8">
              <GraduationCap className="w-6 h-6 text-background" strokeWidth={1.5} />
            </div>
            <h1 className="text-3xl font-semibold tracking-tight mb-4 leading-tight">
              {t("auth.journeyStarts")}
            </h1>
            <p className="text-muted-foreground leading-relaxed">
              {t("auth.joinStudents")}
            </p>
          </motion.div>
        </div>
      </div>

      {/* Right Panel — Form */}
      <div className="flex-1 flex items-center justify-center px-6 py-12">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="w-full max-w-sm"
        >
          {/* Back Link */}
          {otpStep ? (
            <button
              type="button"
              onClick={() => { setOtpStep(false); setOtpCode(""); }}
              className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors mb-8"
            >
              <ArrowLeft className="w-4 h-4" strokeWidth={1.5} />
              {t("common.back")}
            </button>
          ) : (
            <Link 
              to="/" 
              className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors mb-8"
            >
              <ArrowLeft className="w-4 h-4" strokeWidth={1.5} />
              {t("common.back")}
            </Link>
          )}

          {otpStep ? (
            <div>
              <div className="mb-8">
                <div className="w-10 h-10 rounded-xl bg-tint-green flex items-center justify-center mb-5">
                  <ShieldCheck className="w-5 h-5 text-green-brand" strokeWidth={1.5} />
                </div>
                <h1 className="text-2xl font-semibold tracking-tight mb-2">
                  {t("auth.verifyEmail")}
                </h1>
                <p className="text-sm text-muted-foreground">
                  {t("auth.codeSent")} <span className="font-medium text-foreground">{email}</span>
                </p>
              </div>

              <div className="space-y-5">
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
                  className="w-full h-11 rounded-lg"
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
                    className="text-foreground hover:underline font-medium"
                  >
                    {t("auth.resend")}
                  </button>
                </p>
              </div>
            </div>
          ) : (
            <div>
              <div className="mb-8">
                <div className="lg:hidden w-10 h-10 rounded-xl bg-foreground flex items-center justify-center mb-5">
                  <GraduationCap className="w-5 h-5 text-background" strokeWidth={1.5} />
                </div>
                <h1 className="text-2xl font-semibold tracking-tight mb-2">
                  {isSignUp ? t("auth.createAccount") : t("auth.welcomeBack")}
                </h1>
                <p className="text-sm text-muted-foreground">
                  {isSignUp ? t("auth.startJourney") : t("auth.signInToContinue")}
                </p>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
                {isSignUp && (
                  <div className="space-y-1.5">
                    <Label htmlFor="fullName" className="text-sm font-medium">
                      {t("auth.fullName")}
                    </Label>
                    <div className="relative">
                      <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" strokeWidth={1.5} />
                      <Input
                        id="fullName"
                        placeholder="John Doe"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        className="pl-10 h-11 rounded-lg border-border"
                        required
                      />
                    </div>
                  </div>
                )}

                <div className="space-y-1.5">
                  <Label htmlFor="email" className="text-sm font-medium">
                    {t("auth.email")}
                  </Label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" strokeWidth={1.5} />
                    <Input
                      id="email"
                      type="email"
                      placeholder="you@example.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="pl-10 h-11 rounded-lg border-border"
                      required
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="password" className="text-sm font-medium">
                    {t("auth.password")}
                  </Label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" strokeWidth={1.5} />
                    <Input
                      id="password"
                      type="password"
                      placeholder="••••••••"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="pl-10 h-11 rounded-lg border-border"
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
                      className="mt-0.5 rounded"
                    />
                    <Label htmlFor="terms" className="text-sm text-muted-foreground leading-relaxed cursor-pointer">
                      {t("auth.agreeToTerms").split(t("auth.privacyPolicy"))[0]}
                      <Link to="/privacy-policy" className="text-foreground hover:underline font-medium">
                        {t("auth.privacyPolicy")}
                      </Link>{" "}
                      {t("common.and")}{" "}
                      <Link to="/terms-of-service" className="text-foreground hover:underline font-medium">
                        {t("auth.termsOfService")}
                      </Link>
                    </Label>
                  </div>
                )}

                <Button 
                  type="submit" 
                  className="w-full h-11 rounded-lg mt-2"
                  disabled={loading || (isSignUp && !agreedToTerms)}
                >
                  {loading && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                  {isSignUp ? t("auth.signUp") : t("auth.signIn")}
                </Button>
              </form>

              <div className="mt-8 pt-6 border-t border-border">
                <p className="text-center text-sm text-muted-foreground">
                  {isSignUp ? t("auth.haveAccount") : t("auth.noAccount")}{" "}
                  <button
                    type="button"
                    onClick={() => setIsSignUp(!isSignUp)}
                    className="text-foreground hover:underline font-medium"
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
