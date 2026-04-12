
import { Globe } from "@phosphor-icons/react";

export function AISearchWidget({ widgetId }: { widgetId: string }) {
  return (
    <div className="flex flex-col h-full bg-background text-foreground">
      <div className="flex items-center gap-2 px-3 py-2 border-b border-border shrink-0">
        <Globe className="h-4 w-4 text-primary shrink-0" />
        <span className="text-xs font-bold">Perplexity AI</span>
      </div>
      <div className="flex-1 min-h-0">
        <iframe
          src="https://www.perplexity.ai/"
          className="w-full h-full border-0"
          allow="fullscreen"
          sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox"
          title="Perplexity AI"
        />
      </div>
    </div>
  );
}
