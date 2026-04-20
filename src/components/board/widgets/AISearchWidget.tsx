import { Search } from 'lucide-react';

export function AISearchWidget({ widgetId }: { widgetId: string }) {
  return (
    <div className="flex flex-col h-full bg-background text-foreground">
      <div className="flex items-center gap-2 px-3 py-2 border-b border-border shrink-0">
        <Search className="h-4 w-4 text-primary shrink-0" />
        <span className="text-xs font-bold">DuckDuckGo AI</span>
      </div>
      <div className="flex-1 min-h-0">
        <iframe
          src="https://duckduckgo.com/?q=DuckDuckGo+AI+Chat&ia=chat&duckai=1"
          className="w-full h-full border-0"
          allow="fullscreen"
          sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox"
          title="DuckDuckGo AI Chat"
        />
      </div>
    </div>
  );
}
