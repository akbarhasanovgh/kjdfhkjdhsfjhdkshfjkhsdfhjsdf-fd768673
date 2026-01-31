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
            <h1 className="text-3xl font-bold">Terms of Service (Public Offer)</h1>
          </div>

          <div className="prose prose-neutral dark:prose-invert max-w-none space-y-6">
            <p className="text-muted-foreground">Last updated: January 2026</p>

            <section className="space-y-4">
              <h2 className="text-xl font-semibold">1. Acceptance of Terms</h2>
              <p>
                By accessing or using EduPath (the "Platform"), you agree to be bound by these Terms of Service (the "Terms").
                If you do not agree to these Terms, you may not access or use the Platform.
              </p>
            </section>

            <section className="space-y-4">
              <h2 className="text-xl font-semibold">2. Description of Service</h2>
              <p>EduPath is an AI-powered educational and informational platform that provides:</p>
              <ul className="list-disc pl-6 space-y-2">
                <li>University and scholarship information and recommendations</li>
                <li>Learning courses, mock tests, and study materials</li>
                <li>AI-powered advising and analysis tools</li>
                <li>Productivity tools including notebooks, to-do lists, and habit tracking</li>
                <li>Educational battles and interactive quizzes</li>
              </ul>
              <p>All services are provided for educational and informational purposes only.</p>
            </section>

            <section className="space-y-4">
              <h2 className="text-xl font-semibold">3. Important Disclaimer</h2>
              <div className="bg-muted/50 p-4 rounded-lg border">
                <p className="font-medium">EduPath is not affiliated with any university, college, or educational institution.</p>
                <p className="mt-2">We do not guarantee:</p>
                <ul className="list-disc pl-6 space-y-1 mt-2">
                  <li>admission to any institution;</li>
                  <li>scholarships, visas, or academic outcomes.</li>
                </ul>
                <p className="mt-2">Users should rely on official university sources and qualified advisors for final decisions.</p>
              </div>
            </section>

            <section className="space-y-4">
              <h2 className="text-xl font-semibold">4. User Accounts</h2>
              
              <h3 className="text-lg font-medium">4.1 Registration</h3>
              <p>
                To access certain features, you must create an account by providing your name, email address, and password. You agree to provide accurate and up-to-date information.
              </p>

              <h3 className="text-lg font-medium">4.2 Account Security</h3>
              <p>
                You are responsible for safeguarding your credentials and all activities under your account.
                We are not responsible for unauthorized access caused by your actions or negligence.
              </p>

              <h3 className="text-lg font-medium">4.3 Age Requirements</h3>
              <p>
                Users below the minimum age required by applicable law must have parental consent.
              </p>
            </section>

            <section className="space-y-4">
              <h2 className="text-xl font-semibold">5. Subscription Plans</h2>
              <p>EduPath offers Free, Premium, and Elite subscription plans with different features and limits.</p>
              <ul className="list-disc pl-6 space-y-2">
                <li>Subscription fees are charged for digital educational services</li>
                <li>Payments are non-refundable, except where required by law</li>
                <li>We reserve the right to modify pricing and plan features with reasonable notice</li>
              </ul>
            </section>

            <section className="space-y-4">
              <h2 className="text-xl font-semibold">6. Acceptable Use</h2>
              <p>You agree not to:</p>
              <ul className="list-disc pl-6 space-y-2">
                <li>Use the Platform for unlawful purposes</li>
                <li>Share account credentials</li>
                <li>Circumvent usage limits or security measures</li>
                <li>Upload illegal, harmful, or offensive content</li>
                <li>Harass or exploit other users</li>
                <li>Use automated tools without permission</li>
                <li>Reverse engineer or attempt to extract source code</li>
              </ul>
            </section>

            <section className="space-y-4">
              <h2 className="text-xl font-semibold">7. Intellectual Property</h2>
              <p>
                All Platform content, excluding user-generated content, is owned by EduPath or its licensors.
              </p>
              <p>
                User-created content (notes, inputs, uploads) remains owned by the user.
                By using the Platform, you grant EduPath a limited license to store, process, and display such content solely to operate the service.
              </p>
            </section>

            <section className="space-y-4">
              <h2 className="text-xl font-semibold">8. AI Features Disclaimer</h2>
              <p>AI-powered features provide guidance and suggestions only.</p>
              <ul className="list-disc pl-6 space-y-2">
                <li>AI outputs are not professional advice</li>
                <li>Responses may be inaccurate or incomplete</li>
                <li>Users must verify important information independently</li>
                <li>AI should supplement, not replace, human judgment</li>
              </ul>
            </section>

            <section className="space-y-4">
              <h2 className="text-xl font-semibold">9. Service Availability</h2>
              <p>The Platform is provided "as is" and "as available".</p>
              <p>
                We do not guarantee uninterrupted or error-free operation and are not responsible for downtime caused by technical issues, maintenance, or third-party services.
              </p>
            </section>

            <section className="space-y-4">
              <h2 className="text-xl font-semibold">10. Limitation of Liability</h2>
              <p>
                To the maximum extent permitted by law, EduPath shall not be liable for indirect, incidental, or consequential damages, including those related to:
              </p>
              <ul className="list-disc pl-6 space-y-2">
                <li>university applications</li>
                <li>scholarship decisions</li>
                <li>academic performance</li>
                <li>reliance on AI-generated information</li>
              </ul>
            </section>

            <section className="space-y-4">
              <h2 className="text-xl font-semibold">11. Termination</h2>
              <p>
                We may suspend or terminate access for violations of these Terms or suspected abuse.
              </p>
              <p>
                Users may delete their account at any time. Upon termination, access to the Platform ends immediately.
              </p>
            </section>

            <section className="space-y-4">
              <h2 className="text-xl font-semibold">12. Changes to Terms</h2>
              <p>
                We may update these Terms from time to time.
                Continued use of the Platform constitutes acceptance of the updated Terms.
              </p>
            </section>

            <section className="space-y-4">
              <h2 className="text-xl font-semibold">13. Governing Law</h2>
              <p>
                These Terms are governed by the laws of the Republic of Uzbekistan.
                Disputes shall first be resolved through good-faith negotiations.
              </p>
            </section>

            <section className="space-y-4">
              <h2 className="text-xl font-semibold">14. Contact</h2>
              <p>
                For questions regarding these Terms, please contact us via the official contact information on the Platform.
              </p>
            </section>
          </div>
        </motion.div>
      </div>
    </div>
  );
}