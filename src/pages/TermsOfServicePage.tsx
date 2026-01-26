import { motion } from "framer-motion";
import { GraduationCap, ArrowLeft } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";

export default function TermsOfServicePage() {
  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-8 max-w-4xl">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          <Link to="/auth?mode=signup">
            <Button variant="ghost" size="sm" className="mb-6">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Registration
            </Button>
          </Link>

          <div className="flex items-center gap-3 mb-8">
            <div className="w-10 h-10 rounded-lg bg-primary flex items-center justify-center">
              <GraduationCap className="w-6 h-6 text-primary-foreground" />
            </div>
            <h1 className="text-3xl font-bold">Terms of Service</h1>
          </div>

          <div className="prose prose-neutral dark:prose-invert max-w-none space-y-6">
            <p className="text-muted-foreground">
              Last updated: {new Date().toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })}
            </p>

            <section className="space-y-4">
              <h2 className="text-xl font-semibold">1. Acceptance of Terms</h2>
              <p>
                By accessing or using EduPath ("Platform"), you agree to be bound by these Terms of Service ("Terms"). If you do not agree to these Terms, you may not access or use the Platform.
              </p>
            </section>

            <section className="space-y-4">
              <h2 className="text-xl font-semibold">2. Description of Service</h2>
              <p>
                EduPath is an AI-powered educational guidance platform that provides:
              </p>
              <ul className="list-disc pl-6 space-y-2">
                <li>University and scholarship information and recommendations</li>
                <li>Learning courses, mock tests, and study materials</li>
                <li>AI-powered advising and analysis tools</li>
                <li>Productivity tools including notebooks, todos, and habit tracking</li>
                <li>Community features to connect with other students</li>
              </ul>
            </section>

            <section className="space-y-4">
              <h2 className="text-xl font-semibold">3. Important Disclaimer</h2>
              <div className="bg-muted/50 p-4 rounded-lg border">
                <p className="font-medium">
                  EduPath is NOT affiliated with any university, college, or educational institution. We do not guarantee admission to any institution. Our platform provides educational guidance and curated resources, but all final decisions regarding applications should be made in consultation with official university resources and qualified advisors.
                </p>
              </div>
            </section>

            <section className="space-y-4">
              <h2 className="text-xl font-semibold">4. User Accounts</h2>
              <h3 className="text-lg font-medium">4.1 Registration</h3>
              <p>
                To access certain features, you must create an account. You agree to provide accurate, current, and complete information during registration and keep your account information updated.
              </p>

              <h3 className="text-lg font-medium">4.2 Account Security</h3>
              <p>
                You are responsible for maintaining the confidentiality of your account credentials and for all activities that occur under your account. Notify us immediately of any unauthorized use.
              </p>

              <h3 className="text-lg font-medium">4.3 Age Requirements</h3>
              <p>
                Users under 13 years old must have parental consent to use the Platform. By using EduPath, you represent that you meet this requirement.
              </p>
            </section>

            <section className="space-y-4">
              <h2 className="text-xl font-semibold">5. Subscription Plans</h2>
              <p>
                EduPath offers different subscription tiers (Free, Premium, Elite) with varying features and usage limits:
              </p>
              <ul className="list-disc pl-6 space-y-2">
                <li><strong>Free:</strong> Basic access with limited AI requests and features</li>
                <li><strong>Premium:</strong> Enhanced features including code compiler access and increased limits</li>
                <li><strong>Elite:</strong> Full access to all features with highest usage limits</li>
              </ul>
              <p>
                Subscription fees are non-refundable except where required by law. We reserve the right to modify pricing with reasonable notice.
              </p>
            </section>

            <section className="space-y-4">
              <h2 className="text-xl font-semibold">6. Acceptable Use</h2>
              <p>You agree NOT to:</p>
              <ul className="list-disc pl-6 space-y-2">
                <li>Use the Platform for any unlawful purpose</li>
                <li>Share your account credentials with others</li>
                <li>Attempt to circumvent subscription limits or security measures</li>
                <li>Upload harmful, offensive, or inappropriate content</li>
                <li>Harass or harm other users</li>
                <li>Use automated systems to access the Platform without permission</li>
                <li>Reverse engineer or attempt to extract source code</li>
              </ul>
            </section>

            <section className="space-y-4">
              <h2 className="text-xl font-semibold">7. Intellectual Property</h2>
              <p>
                All content on the Platform, including courses, materials, and AI-generated responses, is owned by EduPath or its licensors. You may not reproduce, distribute, or create derivative works without permission.
              </p>
              <p>
                Content you create (notes, uploaded materials) remains yours, but you grant us a license to store and display it as necessary to provide the service.
              </p>
            </section>

            <section className="space-y-4">
              <h2 className="text-xl font-semibold">8. AI Features Disclaimer</h2>
              <p>
                Our AI-powered features are designed to provide guidance and suggestions. However:
              </p>
              <ul className="list-disc pl-6 space-y-2">
                <li>AI recommendations are not professional advice</li>
                <li>AI responses may occasionally be inaccurate or incomplete</li>
                <li>You should verify important information from official sources</li>
                <li>AI analysis should supplement, not replace, professional guidance</li>
              </ul>
            </section>

            <section className="space-y-4">
              <h2 className="text-xl font-semibold">9. Limitation of Liability</h2>
              <p>
                To the maximum extent permitted by law, EduPath shall not be liable for any indirect, incidental, special, consequential, or punitive damages arising from your use of the Platform, including but not limited to:
              </p>
              <ul className="list-disc pl-6 space-y-2">
                <li>University application outcomes</li>
                <li>Scholarship decisions</li>
                <li>Academic performance</li>
                <li>Reliance on AI-generated advice</li>
              </ul>
            </section>

            <section className="space-y-4">
              <h2 className="text-xl font-semibold">10. Termination</h2>
              <p>
                We reserve the right to suspend or terminate your account for violation of these Terms. You may delete your account at any time through your profile settings. Upon termination, your right to use the Platform ceases immediately.
              </p>
            </section>

            <section className="space-y-4">
              <h2 className="text-xl font-semibold">11. Changes to Terms</h2>
              <p>
                We may modify these Terms at any time. Continued use of the Platform after changes constitutes acceptance of the new Terms. We will provide notice of significant changes.
              </p>
            </section>

            <section className="space-y-4">
              <h2 className="text-xl font-semibold">12. Governing Law</h2>
              <p>
                These Terms shall be governed by and construed in accordance with applicable laws. Any disputes shall be resolved through good-faith negotiation first.
              </p>
            </section>

            <section className="space-y-4">
              <h2 className="text-xl font-semibold">13. Contact</h2>
              <p>
                For questions about these Terms, please contact us through our platform.
              </p>
            </section>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
