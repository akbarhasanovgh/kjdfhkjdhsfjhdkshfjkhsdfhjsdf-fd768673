import { Plus, Minus, Locate } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';

interface CanvasControlsProps {
  zoom: number;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onFitToCenter: () => void;
}

export function CanvasControls({ zoom, onZoomIn, onZoomOut, onFitToCenter }: CanvasControlsProps) {
  return (
    <TooltipProvider delayDuration={150}>
      <div className="absolute bottom-4 right-4 z-50 flex items-center gap-0 bg-background/95 backdrop-blur-xl border border-foreground/15 shadow-2xl rounded-xl p-1"
        style={{ boxShadow: '0 8px 32px -8px rgba(0,0,0,0.25), 0 0 0 1px rgba(0,0,0,0.05)' }}>
        <Tooltip>
          <TooltipTrigger asChild>
            <Button variant="ghost" size="icon" className="h-8 w-8 rounded-lg hover:bg-accent/50" onClick={onZoomOut}>
              <Minus className="h-3.5 w-3.5" />
            </Button>
          </TooltipTrigger>
          <TooltipContent side="top" className="text-xs">Kichiklashtirish</TooltipContent>
        </Tooltip>
        <span className="text-xs font-semibold text-muted-foreground w-11 text-center select-none tabular-nums">
          {Math.round(zoom * 100)}%
        </span>
        <Tooltip>
          <TooltipTrigger asChild>
            <Button variant="ghost" size="icon" className="h-8 w-8 rounded-lg hover:bg-accent/50" onClick={onZoomIn}>
              <Plus className="h-3.5 w-3.5" />
            </Button>
          </TooltipTrigger>
          <TooltipContent side="top" className="text-xs">Kattalashtirish</TooltipContent>
        </Tooltip>
        <div className="w-px h-5 bg-foreground/10 mx-0.5" />
        <Tooltip>
          <TooltipTrigger asChild>
            <Button variant="ghost" size="icon" className="h-8 w-8 rounded-lg hover:bg-accent/50" onClick={onFitToCenter}>
              <Locate className="h-3.5 w-3.5" />
            </Button>
          </TooltipTrigger>
          <TooltipContent side="top" className="text-xs">Markazga</TooltipContent>
        </Tooltip>
      </div>
    </TooltipProvider>
  );
}
