import { GraduationCap } from "lucide-react";

export function Footer() {
  return (
    <footer className="border-t border-border py-8 mt-auto">
      <div className="container mx-auto px-4">
        <div className="flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded bg-primary flex items-center justify-center">
              <GraduationCap className="w-4 h-4 text-primary-foreground" />
            </div>
            <span className="text-sm font-medium">UniPath</span>
          </div>
          <p className="text-sm text-muted-foreground">
            Your AI-powered guide to university admissions
          </p>
          <p className="text-xs text-muted-foreground">
            © {new Date().getFullYear()} UniPath. All rights reserved.
          </p>
        </div>
      </div>
    </footer>
  );
}