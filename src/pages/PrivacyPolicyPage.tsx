import { motion } from "framer-motion";
import { GraduationCap, ArrowLeft } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";

export default function PrivacyPolicyPage() {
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
            <h1 className="text-3xl font-bold">Privacy Policy</h1>
          </div>

          <div className="prose prose-neutral dark:prose-invert max-w-none space-y-6">
            <p className="text-muted-foreground">Last updated: 2026</p>

            <p>
              Welcome to EduPath ("we," "our," or "us"). We respect your privacy and are committed to protecting your personal information. This Privacy Policy explains how we collect, use, store, and protect your information when you use our AI-powered educational platform.
            </p>

            <p>By using EduPath, you agree to this Privacy Policy.</p>

            <section className="space-y-4">
              <h2 className="text-xl font-semibold">1. Information We Collect</h2>
              
              <h3 className="text-lg font-medium">1.1 Personal Information</h3>
              <p>We may collect the following information:</p>
              <ul className="list-disc pl-6 space-y-2">
                <li>Email address</li>
                <li>Telegram username (optional)</li>
                <li>Educational background and academic scores (SAT, IELTS, TOEFL, etc.)</li>
                <li>Target countries, universities, and fields of study</li>
                <li>Age and country of residence</li>
              </ul>

              <h3 className="text-lg font-medium">1.2 Usage Data</h3>
              <p>We may collect information related to your activity on the platform, including:</p>
              <ul className="list-disc pl-6 space-y-2">
                <li>Pages visited and features used</li>
                <li>Learning progress and course completion status</li>
                <li>Mock test results and performance data</li>
                <li>Notes, saved content, and AI interactions</li>
              </ul>
            </section>

            <section className="space-y-4">
              <h2 className="text-xl font-semibold">2. How We Use Your Information</h2>
              <p>We use your information to:</p>
              <ul className="list-disc pl-6 space-y-2">
                <li>Provide personalized educational and university-related recommendations</li>
                <li>Power AI-driven analysis and advisory features</li>
                <li>Improve platform performance and user experience</li>
                <li>Enable social features such as the "Mates" section (only if you opt in)</li>
                <li>Communicate important service-related updates</li>
              </ul>
              <p className="font-medium">
                EduPath does not guarantee university admission, scholarships, visas, or academic outcomes.
              </p>
            </section>

            <section className="space-y-4">
              <h2 className="text-xl font-semibold">3. AI Services</h2>
              <p>Some features are powered by artificial intelligence technologies.</p>
              <ul className="list-disc pl-6 space-y-2">
                <li>AI-generated responses are provided for educational and informational purposes only</li>
                <li>AI outputs may be incomplete or inaccurate</li>
                <li>Users are solely responsible for decisions made based on AI-generated content</li>
              </ul>
            </section>

            <section className="space-y-4">
              <h2 className="text-xl font-semibold">4. Data Sharing and Disclosure</h2>
              <p>We do not sell personal data.</p>
              <p>We may share limited information only in the following cases:</p>
              <ul className="list-disc pl-6 space-y-2">
                <li><strong>With your consent:</strong> when you enable social features (e.g., Mates)</li>
                <li><strong>Service providers:</strong> trusted third parties providing cloud hosting, analytics, or AI processing</li>
                <li><strong>Legal obligations:</strong> when required by law or lawful authorities</li>
              </ul>
            </section>

            <section className="space-y-4">
              <h2 className="text-xl font-semibold">5. Data Storage and Security</h2>
              <ul className="list-disc pl-6 space-y-2">
                <li>Data is stored on secure cloud infrastructure</li>
                <li>Reasonable technical and organizational safeguards are used to protect data</li>
                <li>No system is completely secure, and we cannot guarantee absolute security</li>
              </ul>
            </section>

            <section className="space-y-4">
              <h2 className="text-xl font-semibold">6. Data Retention</h2>
              <p>We retain personal data only as long as necessary to:</p>
              <ul className="list-disc pl-6 space-y-2">
                <li>Provide services</li>
                <li>Comply with legal obligations</li>
                <li>Resolve disputes</li>
              </ul>
              <p>You may request deletion of your account and associated data at any time.</p>
            </section>

            <section className="space-y-4">
              <h2 className="text-xl font-semibold">7. Your Rights</h2>
              <p>You have the right to:</p>
              <ul className="list-disc pl-6 space-y-2">
                <li>Access and update your personal information</li>
                <li>Request deletion of your data</li>
                <li>Control visibility of your profile in social features</li>
                <li>Opt out of non-essential communications</li>
              </ul>
            </section>

            <section className="space-y-4">
              <h2 className="text-xl font-semibold">8. Cookies and Analytics</h2>
              <p>
                We use essential cookies for authentication and platform functionality.
                Analytics tools may be used to understand usage patterns and improve services.
              </p>
            </section>

            <section className="space-y-4">
              <h2 className="text-xl font-semibold">9. Children's Privacy</h2>
              <p>
                EduPath is intended for students preparing for higher education.
                Users under the minimum age required by local law must have parental consent.
              </p>
            </section>

            <section className="space-y-4">
              <h2 className="text-xl font-semibold">10. Changes to This Policy</h2>
              <p>
                We may update this Privacy Policy periodically.
                The latest version will always be available on the Platform.
              </p>
              <p>Continued use of EduPath constitutes acceptance of the updated policy.</p>
            </section>

            <section className="space-y-4">
              <h2 className="text-xl font-semibold">11. Contact Us</h2>
              <p>
                If you have any questions regarding this Privacy Policy, please contact us through the official contact information provided on the Platform.
              </p>
            </section>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
