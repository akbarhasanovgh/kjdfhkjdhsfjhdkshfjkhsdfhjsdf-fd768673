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
            <p className="text-muted-foreground">
              Last updated: {new Date().toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })}
            </p>

            <section className="space-y-4">
              <h2 className="text-xl font-semibold">1. Introduction</h2>
              <p>
                Welcome to EduPath ("we," "our," or "us"). We are committed to protecting your privacy and ensuring the security of your personal information. This Privacy Policy explains how we collect, use, disclose, and safeguard your information when you use our AI-powered university admissions guidance platform.
              </p>
            </section>

            <section className="space-y-4">
              <h2 className="text-xl font-semibold">2. Information We Collect</h2>
              <h3 className="text-lg font-medium">2.1 Personal Information</h3>
              <ul className="list-disc pl-6 space-y-2">
                <li>Name and email address</li>
                <li>Telegram username (optional)</li>
                <li>Educational background and academic scores (SAT, IELTS, TOEFL)</li>
                <li>Target countries and fields of study preferences</li>
                <li>Age and country of residence</li>
              </ul>

              <h3 className="text-lg font-medium">2.2 Usage Data</h3>
              <ul className="list-disc pl-6 space-y-2">
                <li>Pages visited and features used</li>
                <li>Learning progress and course completions</li>
                <li>Mock test results and performance data</li>
                <li>Notes and saved content</li>
              </ul>
            </section>

            <section className="space-y-4">
              <h2 className="text-xl font-semibold">3. How We Use Your Information</h2>
              <p>We use the collected information to:</p>
              <ul className="list-disc pl-6 space-y-2">
                <li>Provide personalized university and scholarship recommendations</li>
                <li>Power AI-driven guidance and analysis features</li>
                <li>Track your learning progress across courses and mock tests</li>
                <li>Connect you with other students through the Mates feature (if you opt-in)</li>
                <li>Improve our platform and develop new features</li>
                <li>Send important updates about your account and the platform</li>
              </ul>
            </section>

            <section className="space-y-4">
              <h2 className="text-xl font-semibold">4. Data Sharing and Disclosure</h2>
              <p>
                We do not sell your personal information. We may share your information only in the following circumstances:
              </p>
              <ul className="list-disc pl-6 space-y-2">
                <li><strong>With Your Consent:</strong> When you opt-in to features like Mates, limited profile information becomes visible to other users</li>
                <li><strong>Service Providers:</strong> With trusted third-party services that help us operate our platform (e.g., cloud hosting, AI processing)</li>
                <li><strong>Legal Requirements:</strong> When required by law or to protect our rights and safety</li>
              </ul>
            </section>

            <section className="space-y-4">
              <h2 className="text-xl font-semibold">5. Data Security</h2>
              <p>
                We implement industry-standard security measures to protect your data, including encryption, secure authentication, and regular security audits. However, no method of transmission over the Internet is 100% secure, and we cannot guarantee absolute security.
              </p>
            </section>

            <section className="space-y-4">
              <h2 className="text-xl font-semibold">6. Your Rights</h2>
              <p>You have the right to:</p>
              <ul className="list-disc pl-6 space-y-2">
                <li>Access and download your personal data</li>
                <li>Correct inaccurate information</li>
                <li>Delete your account and associated data</li>
                <li>Opt-out of non-essential communications</li>
                <li>Control visibility of your profile in social features</li>
              </ul>
            </section>

            <section className="space-y-4">
              <h2 className="text-xl font-semibold">7. Cookies and Tracking</h2>
              <p>
                We use essential cookies to maintain your session and preferences. We may also use analytics tools to understand how users interact with our platform to improve the user experience.
              </p>
            </section>

            <section className="space-y-4">
              <h2 className="text-xl font-semibold">8. Children's Privacy</h2>
              <p>
                Our platform is designed for students preparing for university admissions. Users under 13 years old should use the platform with parental consent and supervision.
              </p>
            </section>

            <section className="space-y-4">
              <h2 className="text-xl font-semibold">9. Changes to This Policy</h2>
              <p>
                We may update this Privacy Policy from time to time. We will notify you of any significant changes by posting a notice on our platform or sending you an email.
              </p>
            </section>

            <section className="space-y-4">
              <h2 className="text-xl font-semibold">10. Contact Us</h2>
              <p>
                If you have any questions about this Privacy Policy or our data practices, please contact us through our platform or via email.
              </p>
            </section>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
