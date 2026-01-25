import { GraduationCap } from "lucide-react";
import { Separator } from "@/components/ui/separator";

export function Footer() {
  return (
    <footer className="border-t border-border py-6 sm:py-8 mt-auto safe-area-inset">
      <div className="container mx-auto px-4">
        <div className="flex flex-col items-center gap-4 text-center">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded bg-primary flex items-center justify-center">
              <GraduationCap className="w-4 h-4 text-primary-foreground" />
            </div>
            <span className="text-sm font-medium">EduPath</span>
          </div>
          <p className="text-sm text-muted-foreground max-w-xs sm:max-w-none">
            Your AI-powered guide to university admissions
          </p>
          
          <Separator className="my-2 max-w-md" />
          
          {/* Disclaimer */}
          <p className="text-xs text-muted-foreground/70 max-w-lg leading-relaxed">
            This platform provides educational guidance and curated materials. 
            We are not affiliated with any university and do not guarantee admission.
          </p>
          
          <p className="text-xs text-muted-foreground">
            © {new Date().getFullYear()} EduPath. All rights reserved.
          </p>
        </div>
      </div>
    </footer>
  );
}