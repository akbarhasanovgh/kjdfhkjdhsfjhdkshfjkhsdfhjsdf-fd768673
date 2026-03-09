import { Plus, Minus, Locate } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface CanvasControlsProps {
  zoom: number;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onFitToCenter: () => void;
}

export function CanvasControls({ zoom, onZoomIn, onZoomOut, onFitToCenter }: CanvasControlsProps) {
  return (
    <div className="absolute bottom-4 right-4 z-50 flex items-center gap-1 bg-background/80 backdrop-blur-lg border-2 border-foreground shadow-lg p-1">
      <Button variant="ghost" size="icon" className="h-7 w-7" onClick={onZoomOut} title="Kichiklashtirish">
        <Minus className="h-3.5 w-3.5" />
      </Button>
      <span className="text-xs font-black text-muted-foreground w-10 text-center select-none">
        {Math.round(zoom * 100)}%
      </span>
      <Button variant="ghost" size="icon" className="h-7 w-7" onClick={onZoomIn} title="Kattalashtirish">
        <Plus className="h-3.5 w-3.5" />
      </Button>
      <div className="w-px h-4 bg-border/50 mx-0.5" />
      <Button variant="ghost" size="icon" className="h-7 w-7" onClick={onFitToCenter} title="Markazga">
        <Locate className="h-3.5 w-3.5" />
      </Button>
    </div>
  );
}
