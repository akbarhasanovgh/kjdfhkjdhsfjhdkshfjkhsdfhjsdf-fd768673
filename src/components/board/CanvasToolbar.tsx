import { MousePointer2, StickyNote, Type, Pen, Eraser, Square, Circle, MoveRight, Minus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Slider } from '@/components/ui/slider';
import { ShapeType } from '@/types/board';

export type CanvasTool = 'select' | 'sticky-note' | 'text' | 'pen' | 'eraser' | 'shape';

export interface PenSettings { color: string; size: number; }
export interface ShapeSettings { shapeType: ShapeType; color: string; strokeWidth: number; fill: string; }

const PEN_COLORS = ['#262626', '#dc2626', '#2563eb', '#16a34a', '#ea580c', '#7c3aed', '#eab308', '#ffffff'];

const SHAPE_TYPES: { id: ShapeType; icon: typeof Square; label: string }[] = [
  { id: 'rectangle', icon: Square, label: 'To\'rtburchak' },
  { id: 'circle', icon: Circle, label: 'Doira' },
  { id: 'arrow', icon: MoveRight, label: 'Strelka' },
  { id: 'line', icon: Minus, label: 'Chiziq' },
];

interface CanvasToolbarProps {
  activeTool: CanvasTool;
  onToolChange: (tool: CanvasTool) => void;
  penSettings: PenSettings;
  onPenSettingsChange: (s: PenSettings) => void;
  shapeSettings: ShapeSettings;
  onShapeSettingsChange: (s: ShapeSettings) => void;
  onClearDrawings?: () => void;
}

export function CanvasToolbar({ activeTool, onToolChange, penSettings, onPenSettingsChange, shapeSettings, onShapeSettingsChange, onClearDrawings }: CanvasToolbarProps) {
  const ActiveShapeIcon = SHAPE_TYPES.find(s => s.id === shapeSettings.shapeType)?.icon ?? Square;

  return (
    <TooltipProvider delayDuration={200}>
      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-50 flex items-center gap-0.5 bg-background/80 backdrop-blur-lg border-2 border-foreground shadow-lg p-1">
        <ToolButton active={activeTool === 'select'} label="Tanlash (V)" icon={MousePointer2} onClick={() => onToolChange('select')} />
        <ToolButton active={activeTool === 'sticky-note'} label="Stiker (S)" icon={StickyNote} onClick={() => onToolChange('sticky-note')} />
        <ToolButton active={activeTool === 'text'} label="Matn (T)" icon={Type} onClick={() => onToolChange('text')} />
        <div className="w-px h-5 bg-border mx-0.5" />

        {/* Pen */}
        <Tooltip>
          <Popover>
            <TooltipTrigger asChild>
              <PopoverTrigger asChild>
                <Button variant={activeTool === 'pen' ? 'secondary' : 'ghost'} size="icon" className={`h-8 w-8 relative ${activeTool === 'pen' ? 'bg-accent text-accent-foreground' : ''}`} onClick={() => onToolChange('pen')}>
                  <Pen className="h-4 w-4" />
                  <span className="absolute bottom-0.5 right-0.5 h-2 w-2 rounded-full border border-card" style={{ background: penSettings.color }} />
                </Button>
              </PopoverTrigger>
            </TooltipTrigger>
            <TooltipContent side="top" className="text-xs">Qalam (P)</TooltipContent>
            <PopoverContent side="top" className="w-52 p-3" align="center">
              <div className="space-y-3">
                <div>
                  <p className="text-[11px] font-medium text-muted-foreground mb-1.5">Rang</p>
                  <div className="flex gap-1.5 flex-wrap">
                    {PEN_COLORS.map(c => (
                      <button key={c} className={`h-5 w-5 rounded-full border-2 transition-transform hover:scale-110 ${penSettings.color === c ? 'border-foreground scale-110' : c === '#ffffff' ? 'border-muted-foreground/40' : 'border-transparent'}`} style={{ background: c }} onClick={() => onPenSettingsChange({ ...penSettings, color: c })} />
                    ))}
                  </div>
                </div>
                <div>
                  <p className="text-[11px] font-medium text-muted-foreground mb-1.5">O'lcham: {penSettings.size}px</p>
                  <Slider value={[penSettings.size]} onValueChange={([v]) => onPenSettingsChange({ ...penSettings, size: v })} min={1} max={12} step={1} className="w-full" />
                </div>
                {onClearDrawings && (
                  <Button variant="outline" size="sm" className="w-full text-xs h-7" onClick={onClearDrawings}>Hammasini o'chirish</Button>
                )}
              </div>
            </PopoverContent>
          </Popover>
        </Tooltip>

        {/* Shape */}
        <Tooltip>
          <Popover>
            <TooltipTrigger asChild>
              <PopoverTrigger asChild>
                <Button variant={activeTool === 'shape' ? 'secondary' : 'ghost'} size="icon" className={`h-8 w-8 relative ${activeTool === 'shape' ? 'bg-accent text-accent-foreground' : ''}`} onClick={() => onToolChange('shape')}>
                  <ActiveShapeIcon className="h-4 w-4" />
                  <span className="absolute bottom-0.5 right-0.5 h-2 w-2 rounded-full border border-card" style={{ background: shapeSettings.color }} />
                </Button>
              </PopoverTrigger>
            </TooltipTrigger>
            <TooltipContent side="top" className="text-xs">Shakllar (R)</TooltipContent>
            <PopoverContent side="top" className="w-56 p-3" align="center">
              <div className="space-y-3">
                <div>
                  <p className="text-[11px] font-medium text-muted-foreground mb-1.5">Shakl</p>
                  <div className="flex gap-1">
                    {SHAPE_TYPES.map(st => (
                      <Button key={st.id} variant={shapeSettings.shapeType === st.id ? 'secondary' : 'ghost'} size="icon" className={`h-8 w-8 ${shapeSettings.shapeType === st.id ? 'bg-accent text-accent-foreground' : ''}`} onClick={() => onShapeSettingsChange({ ...shapeSettings, shapeType: st.id })}>
                        <st.icon className="h-4 w-4" />
                      </Button>
                    ))}
                  </div>
                </div>
                <div>
                  <p className="text-[11px] font-medium text-muted-foreground mb-1.5">Chiziq rangi</p>
                  <div className="flex gap-1.5 flex-wrap">
                    {PEN_COLORS.map(c => (
                      <button key={c} className={`h-5 w-5 rounded-full border-2 transition-transform hover:scale-110 ${shapeSettings.color === c ? 'border-foreground scale-110' : c === '#ffffff' ? 'border-muted-foreground/40' : 'border-transparent'}`} style={{ background: c }} onClick={() => onShapeSettingsChange({ ...shapeSettings, color: c })} />
                    ))}
                  </div>
                </div>
                {(shapeSettings.shapeType === 'rectangle' || shapeSettings.shapeType === 'circle') && (
                  <div>
                    <p className="text-[11px] font-medium text-muted-foreground mb-1.5">To'ldirish</p>
                    <div className="flex gap-1.5 flex-wrap">
                      <button className={`h-5 w-5 rounded-full border-2 transition-transform hover:scale-110 ${shapeSettings.fill === 'none' ? 'border-foreground scale-110' : 'border-muted-foreground/40'}`} style={{ background: 'transparent', backgroundImage: 'linear-gradient(135deg, transparent 45%, hsl(var(--destructive)) 45%, hsl(var(--destructive)) 55%, transparent 55%)' }} onClick={() => onShapeSettingsChange({ ...shapeSettings, fill: 'none' })} />
                      {PEN_COLORS.map(c => (
                        <button key={c} className={`h-5 w-5 rounded-full border-2 transition-transform hover:scale-110 ${shapeSettings.fill === c ? 'border-foreground scale-110' : c === '#ffffff' ? 'border-muted-foreground/40' : 'border-transparent'}`} style={{ background: c }} onClick={() => onShapeSettingsChange({ ...shapeSettings, fill: c })} />
                      ))}
                    </div>
                  </div>
                )}
                <div>
                  <p className="text-[11px] font-medium text-muted-foreground mb-1.5">Qalinlik: {shapeSettings.strokeWidth}px</p>
                  <Slider value={[shapeSettings.strokeWidth]} onValueChange={([v]) => onShapeSettingsChange({ ...shapeSettings, strokeWidth: v })} min={1} max={8} step={1} className="w-full" />
                </div>
              </div>
            </PopoverContent>
          </Popover>
        </Tooltip>

        <div className="w-px h-5 bg-border mx-0.5" />
        <ToolButton active={activeTool === 'eraser'} label="O'chirg'ich (E)" icon={Eraser} onClick={() => onToolChange('eraser')} />
      </div>
    </TooltipProvider>
  );
}

function ToolButton({ active, label, icon: Icon, onClick }: { active: boolean; label: string; icon: typeof MousePointer2; onClick: () => void }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button variant={active ? 'secondary' : 'ghost'} size="icon" className={`h-8 w-8 ${active ? 'bg-accent text-accent-foreground' : ''}`} onClick={onClick}>
          <Icon className="h-4 w-4" />
        </Button>
      </TooltipTrigger>
      <TooltipContent side="top" className="text-xs">{label}</TooltipContent>
    </Tooltip>
  );
}
