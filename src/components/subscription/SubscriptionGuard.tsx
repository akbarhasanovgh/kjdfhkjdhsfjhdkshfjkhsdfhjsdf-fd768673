import { ReactNode } from "react";
import { useSubscription, SubscriptionTier } from "@/hooks/useSubscription";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Lock, Crown, Sparkles, ExternalLink } from "lucide-react";
import { Link } from "react-router-dom";

interface SubscriptionGuardProps {
  children: ReactNode;
  requiredTier?: SubscriptionTier;
  featureName?: string;
  usageType?: "ai_requests" | "dictionary_lookups" | "notes_created" | "extracurricular_analysis";
  showUpgradePrompt?: boolean;
}

const TELEGRAM_LINK = "https://t.me/akbariouz";

export function SubscriptionGuard({ 
  children, 
  requiredTier = "premium",
  featureName = "this feature",
  usageType,
  showUpgradePrompt = true
}: SubscriptionGuardProps) {
  const { tier, canPerformAction, getLimits, isLoading } = useSubscription();

  if (isLoading) {
    return <div className="animate-pulse h-32 bg-muted rounded-lg" />;
  }

  // Check tier access
  const tierOrder: SubscriptionTier[] = ["free", "premium", "elite"];
  const userTierIndex = tierOrder.indexOf(tier);
  const requiredTierIndex = tierOrder.indexOf(requiredTier);
  
  if (userTierIndex < requiredTierIndex) {
    if (!showUpgradePrompt) return null;
    
    return (
      <Card className="border-2 border-dashed border-primary/30 bg-gradient-to-br from-primary/5 to-transparent">
        <CardHeader className="text-center pb-4">
          <div className="mx-auto w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center mb-3">
            {requiredTier === "elite" ? (
              <Crown className="h-6 w-6 text-amber-500" />
            ) : (
              <Lock className="h-6 w-6 text-primary" />
            )}
          </div>
          <CardTitle className="text-lg">
            {requiredTier === "elite" ? "Elite" : "Premium"} Feature
          </CardTitle>
          <CardDescription>
            Upgrade to {requiredTier} to access {featureName}
          </CardDescription>
        </CardHeader>
        <CardContent className="text-center pb-6">
          <Button asChild className="gap-2">
            <a href={TELEGRAM_LINK} target="_blank" rel="noopener noreferrer">
              <Sparkles className="h-4 w-4" />
              Upgrade Now
              <ExternalLink className="h-3 w-3" />
            </a>
          </Button>
          <p className="text-xs text-muted-foreground mt-3">
            Contact @akbariouz on Telegram to upgrade
          </p>
        </CardContent>
      </Card>
    );
  }

  // Check usage limits
  if (usageType && !canPerformAction(usageType)) {
    const limits = getLimits();
    const limit = limits[usageType];
    
    if (!showUpgradePrompt) return null;

    return (
      <Card className="border-amber-500/30 bg-amber-500/5">
        <CardHeader className="text-center pb-4">
          <div className="mx-auto w-12 h-12 rounded-full bg-amber-500/10 flex items-center justify-center mb-3">
            <Lock className="h-6 w-6 text-amber-500" />
          </div>
          <CardTitle className="text-lg">Usage Limit Reached</CardTitle>
          <CardDescription>
            You've used {limit.used}/{limit.max} {usageType.replace(/_/g, " ")} this month
          </CardDescription>
        </CardHeader>
        <CardContent className="text-center pb-6">
          {tier !== "elite" && (
            <>
              <Button asChild className="gap-2">
                <a href={TELEGRAM_LINK} target="_blank" rel="noopener noreferrer">
                  <Sparkles className="h-4 w-4" />
                  Upgrade for More
                  <ExternalLink className="h-3 w-3" />
                </a>
              </Button>
              <p className="text-xs text-muted-foreground mt-3">
                Contact @akbariouz on Telegram to upgrade
              </p>
            </>
          )}
          {tier === "elite" && (
            <p className="text-sm text-muted-foreground">
              Your limit resets at the start of your next billing cycle
            </p>
          )}
        </CardContent>
      </Card>
    );
  }

  return <>{children}</>;
}

export function UsageBadge({ 
  usageType 
}: { 
  usageType: "ai_requests" | "dictionary_lookups" | "notes_created" | "extracurricular_analysis" 
}) {
  const { getLimits, tier } = useSubscription();
  const limits = getLimits();
  const limit = limits[usageType];
  
  const percentage = (limit.used / limit.max) * 100;
  const isNearLimit = percentage >= 80;
  const isAtLimit = percentage >= 100;

  return (
    <Badge 
      variant={isAtLimit ? "destructive" : isNearLimit ? "secondary" : "outline"}
      className="text-xs"
    >
      {limit.used}/{limit.max === 999999 ? "∞" : limit.max}
    </Badge>
  );
}

export function TierBadge() {
  const { tier } = useSubscription();
  
  if (tier === "elite") {
    return (
      <Badge className="bg-gradient-to-r from-amber-500 to-orange-500 text-white border-0">
        <Crown className="h-3 w-3 mr-1" />
        Elite
      </Badge>
    );
  }
  
  if (tier === "premium") {
    return (
      <Badge className="bg-gradient-to-r from-purple-500 to-pink-500 text-white border-0">
        <Sparkles className="h-3 w-3 mr-1" />
        Premium
      </Badge>
    );
  }
  
  return (
    <Badge variant="outline">Free</Badge>
  );
}
