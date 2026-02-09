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
          toast.error("Please agree to the Privacy Policy and Terms of Service");
          setLoading(false);
          return;
        }

        // Check if email is already registered
        const checkRes = await supabase.functions.invoke("send-verification-email", {
          body: { action: "check-email", email },
        });
        if (checkRes.data?.exists) {
          toast.error("Этот email уже зарегистрирован. Пожалуйста, войдите в аккаунт.");
          setLoading(false);
          return;
        }

        // Send verification code
        await sendVerificationCode(email);
        toast.success("Verification code sent to your email!");
        setOtpStep(true);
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

  const handleVerifyOtp = async () => {
    if (otpCode.length !== 6) return;
    setLoading(true);

    try {
      await verifyCode(email, otpCode);

      // Now create the account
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
          toast.error("This email is already registered. Please sign in.");
        } else {
          toast.error(error.message);
        }
        return;
      }

      toast.success("Account created! Redirecting...");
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
      toast.success("New code sent!");
    } catch {
      toast.error("Failed to resend code");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex bg-background">
      {/* Left Panel - Geometric Design */}
      <div className="hidden lg:flex lg:w-1/2 relative bg-foreground overflow-hidden">
        <div className="absolute top-0 left-0 w-1/2 h-1/3 bg-coral" />
        <div className="absolute top-1/3 right-0 w-2/3 h-1/3 bg-blue-brand" />
        <div className="absolute bottom-0 left-1/4 w-1/2 h-1/3 bg-yellow-brand" />
        
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ duration: 0.8, delay: 0.2, ease: [0.22, 1, 0.36, 1] }}
          className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-64 h-64 rounded-full bg-pink-brand"
        />
        
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ duration: 0.5, delay: 0.5 }}
          className="absolute top-20 right-20 w-16 h-16 rounded-full bg-background"
        />
        
        <div className="relative z-10 flex flex-col justify-end p-16 text-background">
          <div className="max-w-md">
            <div className="w-16 h-16 bg-background flex items-center justify-center mb-8">
              <GraduationCap className="w-9 h-9 text-foreground" />
            </div>
            <h1 className="text-4xl font-black tracking-tight mb-4 uppercase">
              Your journey starts here.
            </h1>
            <p className="text-background/80 text-lg leading-relaxed">
              Join thousands of students on their path to success with EduPath's AI-powered guidance.
            </p>
          </div>
        </div>
      </div>

      {/* Right Panel - Form */}
      <div className="flex-1 flex items-center justify-center px-6 py-12">
        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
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
              Back
            </button>
          ) : (
            <Link 
              to="/" 
              className="inline-flex items-center gap-2 text-sm font-bold uppercase tracking-wide text-muted-foreground hover:text-foreground transition-colors mb-8"
            >
              <ArrowLeft className="w-4 h-4" />
              Back
            </Link>
          )}

          {otpStep ? (
            /* OTP Verification Step */
            <div>
              <div className="mb-10">
                <div className="w-14 h-14 bg-foreground flex items-center justify-center mb-6">
                  <ShieldCheck className="w-7 h-7 text-background" />
                </div>
                <h1 className="text-3xl sm:text-4xl font-black tracking-tight mb-3 uppercase">
                  Verify Email
                </h1>
                <p className="text-muted-foreground">
                  We sent a 6-digit code to <span className="font-bold text-foreground">{email}</span>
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
                    className="w-full"
                    disabled={loading || otpCode.length !== 6}
                    onClick={handleVerifyOtp}
                  >
                    {loading && <Loader2 className="w-5 h-5 mr-2 animate-spin" />}
                    Verify & Create Account
                  </Button>
                </motion.div>

                <p className="text-center text-sm text-muted-foreground">
                  Didn't receive the code?{" "}
                  <button
                    type="button"
                    onClick={handleResendCode}
                    disabled={loading}
                    className="text-foreground hover:underline font-bold"
                  >
                    Resend
                  </button>
                </p>
              </div>
            </div>
          ) : (
            /* Login / Signup Form */
            <div>
              <div className="mb-10">
                <div className="lg:hidden w-14 h-14 bg-foreground flex items-center justify-center mb-6">
                  <GraduationCap className="w-7 h-7 text-background" />
                </div>
                <h1 className="text-3xl sm:text-4xl font-black tracking-tight mb-3 uppercase">
                  {isSignUp ? "Create Account" : "Welcome Back"}
                </h1>
                <p className="text-muted-foreground">
                  {isSignUp
                    ? "Start your journey to your dream university"
                    : "Sign in to continue your journey"}
                </p>
              </div>

              <form onSubmit={handleSubmit} className="space-y-5">
                {isSignUp && (
                  <div className="space-y-2">
                    <Label htmlFor="fullName" className="text-sm font-bold uppercase tracking-wide">
                      Full Name
                    </Label>
                    <div className="relative">
                      <User className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                      <Input
                        id="fullName"
                        placeholder="John Doe"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        className="pl-12"
                        required
                      />
                    </div>
                  </div>
                )}

                <div className="space-y-2">
                  <Label htmlFor="email" className="text-sm font-bold uppercase tracking-wide">
                    Email
                  </Label>
                  <div className="relative">
                    <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                    <Input
                      id="email"
                      type="email"
                      placeholder="you@example.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="pl-12"
                      required
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="password" className="text-sm font-bold uppercase tracking-wide">
                    Password
                  </Label>
                  <div className="relative">
                    <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                    <Input
                      id="password"
                      type="password"
                      placeholder="••••••••"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="pl-12"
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
                      className="mt-1 border-2 border-foreground"
                    />
                    <Label htmlFor="terms" className="text-sm text-muted-foreground leading-relaxed cursor-pointer">
                      I agree to the{" "}
                      <Link to="/privacy-policy" className="text-foreground hover:underline font-bold">
                        Privacy Policy
                      </Link>{" "}
                      and{" "}
                      <Link to="/terms-of-service" className="text-foreground hover:underline font-bold">
                        Terms of Service
                      </Link>
                    </Label>
                  </div>
                )}

                <motion.div whileTap={{ scale: 0.98 }} className="pt-2">
                  <Button 
                    type="submit" 
                    size="lg"
                    className="w-full"
                    disabled={loading || (isSignUp && !agreedToTerms)}
                  >
                    {loading && <Loader2 className="w-5 h-5 mr-2 animate-spin" />}
                    {isSignUp ? "Sign Up" : "Sign In"}
                  </Button>
                </motion.div>
              </form>

              <div className="mt-10 pt-6 border-t-2 border-foreground/10">
                <p className="text-center text-sm text-muted-foreground">
                  {isSignUp ? "Already have an account?" : "Don't have an account?"}{" "}
                  <button
                    type="button"
                    onClick={() => setIsSignUp(!isSignUp)}
                    className="text-foreground hover:underline font-bold uppercase"
                  >
                    {isSignUp ? "Sign In" : "Sign Up"}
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
