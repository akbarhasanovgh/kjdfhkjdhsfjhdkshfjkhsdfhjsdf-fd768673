
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { useBoardStore } from '@/stores/boardStore';
import { useEffect, useState } from 'react';
import { Crosshair, Minus, Plus } from "@phosphor-icons/react";

function useIsLargeScreen() {
  const [isLarge, setIsLarge] = useState(false);
  useEffect(() => {
    const mql = window.matchMedia('(min-width: 2560px)');
    const onChange = () => setIsLarge(mql.matches);
    mql.addEventListener('change', onChange);
    setIsLarge(mql.matches);
    return () => mql.removeEventListener('change', onChange);
  }, []);
  return isLarge;
}

interface CanvasControlsProps {
  zoom: number;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onFitToCenter: () => void;
  classroomMode?: boolean;
}

export function CanvasControls({ zoom, onZoomIn, onZoomOut, onFitToCenter, classroomMode = false }: CanvasControlsProps) {
  const compactUI = useBoardStore(s => s.compactUI);
  const isLargeScreen = useIsLargeScreen();
  const isLarge = (classroomMode && !compactUI) || (!classroomMode && isLargeScreen);
  const btnSize = isLarge ? 'h-12 w-12 rounded-xl' : 'h-8 w-8 rounded-lg';
  const iconSize = isLarge ? 'h-5 w-5' : 'h-3.5 w-3.5';
  const textSize = isLarge ? 'text-base w-16' : 'text-xs w-11';
  const dividerH = isLarge ? 'h-8' : 'h-5';

  return (
    <TooltipProvider delayDuration={150}>
       <div className={`fixed bottom-4 left-4 z-50 flex items-center gap-0 bg-background/95 backdrop-blur-xl border border-foreground/15 shadow-2xl p-1 ${
        isLarge ? 'rounded-xl p-1.5' : 'rounded-xl'
      }`}
        style={{ boxShadow: '0 8px 32px -8px rgba(0,0,0,0.25), 0 0 0 1px rgba(0,0,0,0.05)' }}>
        <Tooltip>
          <TooltipTrigger asChild>
            <Button variant="ghost" size="icon" className={`${btnSize} hover:bg-accent/50`} onClick={onZoomOut}>
              <Minus className={iconSize} />
            </Button>
          </TooltipTrigger>
          <TooltipContent side="top" className="text-xs">Kichiklashtirish</TooltipContent>
        </Tooltip>
        <span className={`${textSize} font-semibold text-muted-foreground text-center select-none tabular-nums`}>
          {Math.round(zoom * 100)}%
        </span>
        <Tooltip>
          <TooltipTrigger asChild>
            <Button variant="ghost" size="icon" className={`${btnSize} hover:bg-accent/50`} onClick={onZoomIn}>
              <Plus className={iconSize} />
            </Button>
          </TooltipTrigger>
          <TooltipContent side="top" className="text-xs">Kattalashtirish</TooltipContent>
        </Tooltip>
        <div className={`w-px ${dividerH} bg-foreground/10 mx-0.5`} />
        <Tooltip>
          <TooltipTrigger asChild>
            <Button variant="ghost" size="icon" className={`${btnSize} hover:bg-accent/50`} onClick={onFitToCenter}>
              <Crosshair className={iconSize} />
            </Button>
          </TooltipTrigger>
          <TooltipContent side="top" className="text-xs">Markazga</TooltipContent>
        </Tooltip>
      </div>
    </TooltipProvider>
  );
}
