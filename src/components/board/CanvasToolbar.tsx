import { MousePointer2, Hand, StickyNote, Type, Pen, Eraser, Square, Circle, MoveRight, Minus, Undo2, Redo2, Trash2, Diamond, Triangle, Star, Hexagon, Pointer } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Slider } from '@/components/ui/slider';
import { ShapeType } from '@/types/board';

export type CanvasTool = 'select' | 'hand' | 'sticky-note' | 'text' | 'pen' | 'eraser' | 'shape' | 'laser';

export interface PenSettings { color: string; size: number; }
export interface ShapeSettings { shapeType: ShapeType; color: string; strokeWidth: number; fill: string; }
export interface TextSettings { fontSize: number; fontFamily: string; color: string; hasBg: boolean; }

const PEN_COLORS = ['#262626', '#dc2626', '#2563eb', '#16a34a', '#ea580c', '#7c3aed', '#eab308', '#ffffff'];

const TEXT_FONTS = [
  { label: 'Sans', value: 'Inter' },
  { label: 'Serif', value: 'Georgia' },
  { label: 'Mono', value: 'monospace' },
  { label: 'Cursive', value: 'cursive' },
];

const TEXT_SIZES = [12, 14, 16, 20, 24, 32, 40, 56, 72];

const SHAPE_TYPES: { id: ShapeType; icon: typeof Square; label: string }[] = [
  { id: 'rectangle', icon: Square, label: 'To\'rtburchak' },
  { id: 'circle', icon: Circle, label: 'Doira' },
  { id: 'diamond', icon: Diamond, label: 'Romb' },
  { id: 'triangle', icon: Triangle, label: 'Uchburchak' },
  { id: 'star', icon: Star, label: 'Yulduz' },
  { id: 'hexagon', icon: Hexagon, label: 'Oltiburchak' },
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
  textSettings: TextSettings;
  onTextSettingsChange: (s: TextSettings) => void;
  onClearDrawings?: () => void;
  canUndo?: boolean;
  canRedo?: boolean;
  onUndo?: () => void;
  onRedo?: () => void;
}

export function CanvasToolbar({ activeTool, onToolChange, penSettings, onPenSettingsChange, shapeSettings, onShapeSettingsChange, textSettings, onTextSettingsChange, onClearDrawings, canUndo, canRedo, onUndo, onRedo }: CanvasToolbarProps) {
  const ActiveShapeIcon = SHAPE_TYPES.find(s => s.id === shapeSettings.shapeType)?.icon ?? Square;

  return (
    <TooltipProvider delayDuration={150}>
      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-50 flex items-center gap-0 bg-background/95 backdrop-blur-xl border border-foreground/15 shadow-2xl rounded-xl p-1"
        style={{ boxShadow: '0 8px 32px -8px rgba(0,0,0,0.25), 0 0 0 1px rgba(0,0,0,0.05)' }}>
        
        {/* Undo / Redo */}
        <ToolButton active={false} label="Orqaga (Ctrl+Z)" icon={Undo2} onClick={onUndo} disabled={!canUndo} />
        <ToolButton active={false} label="Oldinga (Ctrl+Y)" icon={Redo2} onClick={onRedo} disabled={!canRedo} />

        <Divider />

        {/* Core tools */}
        <ToolButton active={activeTool === 'select'} label="Tanlash (V)" icon={MousePointer2} onClick={() => onToolChange('select')} />
        <ToolButton active={activeTool === 'hand'} label="Qo'l (H / Bo'sh joy)" icon={Hand} onClick={() => onToolChange('hand')} />

        <Divider />

        {/* Drawing tools */}
        <Tooltip>
          <Popover>
            <TooltipTrigger asChild>
              <PopoverTrigger asChild>
                <Button variant="ghost" size="icon" className={`h-9 w-9 rounded-lg relative transition-all ${activeTool === 'pen' ? 'bg-accent text-accent-foreground shadow-sm' : 'hover:bg-accent/50'}`} onClick={() => onToolChange('pen')}>
                  <Pen className="h-4 w-4" />
                  <span className="absolute bottom-0.5 right-0.5 h-2.5 w-2.5 rounded-full border-2 border-background shadow-sm" style={{ background: penSettings.color }} />
                </Button>
              </PopoverTrigger>
            </TooltipTrigger>
            <TooltipContent side="top" className="text-xs font-medium">Qalam (P)</TooltipContent>
            <PopoverContent side="top" className="w-56 p-3 rounded-xl shadow-2xl border-foreground/10" align="center">
              <div className="space-y-3">
                <div>
                  <p className="text-[11px] font-semibold text-muted-foreground mb-2">Rang</p>
                  <div className="flex gap-1.5 flex-wrap">
                    {PEN_COLORS.map(c => (
                      <button key={c} className={`h-6 w-6 rounded-full border-2 transition-all hover:scale-110 ${penSettings.color === c ? 'border-foreground scale-110 ring-2 ring-foreground/20' : c === '#ffffff' ? 'border-muted-foreground/30' : 'border-transparent'}`} style={{ background: c }} onClick={() => onPenSettingsChange({ ...penSettings, color: c })} />
                    ))}
                  </div>
                </div>
                <div>
                  <p className="text-[11px] font-semibold text-muted-foreground mb-2">Qalinlik: {penSettings.size}px</p>
                  <div className="flex items-center gap-3">
                    <div className="h-1 w-1 rounded-full bg-foreground" />
                    <Slider value={[penSettings.size]} onValueChange={([v]) => onPenSettingsChange({ ...penSettings, size: v })} min={1} max={20} step={1} className="flex-1" />
                    <div className="h-3 w-3 rounded-full bg-foreground" />
                  </div>
                </div>
                {onClearDrawings && (
                  <Button variant="outline" size="sm" className="w-full text-xs h-8 rounded-lg gap-1.5" onClick={onClearDrawings}>
                    <Trash2 className="h-3 w-3" />
                    Hammasini o'chirish
                  </Button>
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
                <Button variant="ghost" size="icon" className={`h-9 w-9 rounded-lg relative transition-all ${activeTool === 'shape' ? 'bg-accent text-accent-foreground shadow-sm' : 'hover:bg-accent/50'}`} onClick={() => onToolChange('shape')}>
                  <ActiveShapeIcon className="h-4 w-4" />
                  <span className="absolute bottom-0.5 right-0.5 h-2.5 w-2.5 rounded-full border-2 border-background shadow-sm" style={{ background: shapeSettings.color }} />
                </Button>
              </PopoverTrigger>
            </TooltipTrigger>
            <TooltipContent side="top" className="text-xs font-medium">Shakllar (R)</TooltipContent>
            <PopoverContent side="top" className="w-60 p-3 rounded-xl shadow-2xl border-foreground/10" align="center">
              <div className="space-y-3">
                <div>
                  <p className="text-[11px] font-semibold text-muted-foreground mb-2">Shakl</p>
                  <div className="flex gap-1">
                    {SHAPE_TYPES.map(st => (
                      <Button key={st.id} variant="ghost" size="icon" className={`h-9 w-9 rounded-lg ${shapeSettings.shapeType === st.id ? 'bg-accent text-accent-foreground shadow-sm' : 'hover:bg-accent/50'}`} onClick={() => onShapeSettingsChange({ ...shapeSettings, shapeType: st.id })}>
                        <st.icon className="h-4 w-4" />
                      </Button>
                    ))}
                  </div>
                </div>
                <div>
                  <p className="text-[11px] font-semibold text-muted-foreground mb-2">Chiziq rangi</p>
                  <div className="flex gap-1.5 flex-wrap">
                    {PEN_COLORS.map(c => (
                      <button key={c} className={`h-6 w-6 rounded-full border-2 transition-all hover:scale-110 ${shapeSettings.color === c ? 'border-foreground scale-110 ring-2 ring-foreground/20' : c === '#ffffff' ? 'border-muted-foreground/30' : 'border-transparent'}`} style={{ background: c }} onClick={() => onShapeSettingsChange({ ...shapeSettings, color: c })} />
                    ))}
                  </div>
                </div>
                {!['line', 'arrow'].includes(shapeSettings.shapeType) && (
                  <div>
                    <p className="text-[11px] font-semibold text-muted-foreground mb-2">To'ldirish</p>
                    <div className="flex gap-1.5 flex-wrap">
                      <button className={`h-6 w-6 rounded-full border-2 transition-all hover:scale-110 ${shapeSettings.fill === 'none' ? 'border-foreground scale-110 ring-2 ring-foreground/20' : 'border-muted-foreground/30'}`} style={{ background: 'transparent', backgroundImage: 'linear-gradient(135deg, transparent 45%, hsl(var(--destructive)) 45%, hsl(var(--destructive)) 55%, transparent 55%)' }} onClick={() => onShapeSettingsChange({ ...shapeSettings, fill: 'none' })} />
                      {PEN_COLORS.map(c => (
                        <button key={c} className={`h-6 w-6 rounded-full border-2 transition-all hover:scale-110 ${shapeSettings.fill === c ? 'border-foreground scale-110 ring-2 ring-foreground/20' : c === '#ffffff' ? 'border-muted-foreground/30' : 'border-transparent'}`} style={{ background: c }} onClick={() => onShapeSettingsChange({ ...shapeSettings, fill: c })} />
                      ))}
                    </div>
                  </div>
                )}
                <div>
                  <p className="text-[11px] font-semibold text-muted-foreground mb-2">Qalinlik: {shapeSettings.strokeWidth}px</p>
                  <Slider value={[shapeSettings.strokeWidth]} onValueChange={([v]) => onShapeSettingsChange({ ...shapeSettings, strokeWidth: v })} min={1} max={8} step={1} className="w-full" />
                </div>
              </div>
            </PopoverContent>
          </Popover>
        </Tooltip>

        <ToolButton active={activeTool === 'eraser'} label="O'chirg'ich (E)" icon={Eraser} onClick={() => onToolChange('eraser')} />
        <ToolButton active={activeTool === 'laser'} label="Lazer (L)" icon={Pointer} onClick={() => onToolChange('laser')} />

        <Divider />

        {/* Placement tools */}
        <ToolButton active={activeTool === 'sticky-note'} label="Stiker (S)" icon={StickyNote} onClick={() => onToolChange('sticky-note')} />

        {/* Text with settings */}
        <Tooltip>
          <Popover>
            <TooltipTrigger asChild>
              <PopoverTrigger asChild>
                <Button variant="ghost" size="icon" className={`h-9 w-9 rounded-lg relative transition-all ${activeTool === 'text' ? 'bg-accent text-accent-foreground shadow-sm' : 'hover:bg-accent/50'}`} onClick={() => onToolChange('text')}>
                  <Type className="h-4 w-4" />
                  {textSettings.color && <span className="absolute bottom-0.5 right-0.5 h-2.5 w-2.5 rounded-full border-2 border-background shadow-sm" style={{ background: textSettings.color }} />}
                </Button>
              </PopoverTrigger>
            </TooltipTrigger>
            <TooltipContent side="top" className="text-xs font-medium">Matn (T)</TooltipContent>
            <PopoverContent side="top" className="w-60 p-3 rounded-xl shadow-2xl border-foreground/10" align="center">
              <div className="space-y-3">
                <div>
                  <p className="text-[11px] font-semibold text-muted-foreground mb-2">O'lcham: {textSettings.fontSize}px</p>
                  <div className="flex flex-wrap gap-1">
                    {TEXT_SIZES.map(s => (
                      <button
                        key={s}
                        onClick={() => onTextSettingsChange({ ...textSettings, fontSize: s })}
                        className={`px-2 py-1 text-[10px] font-bold rounded-md transition-all ${textSettings.fontSize === s ? 'bg-foreground text-background shadow-sm' : 'bg-accent/50 text-muted-foreground hover:bg-accent'}`}
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <p className="text-[11px] font-semibold text-muted-foreground mb-2">Shrift</p>
                  <div className="flex gap-1">
                    {TEXT_FONTS.map(f => (
                      <button
                        key={f.value}
                        onClick={() => onTextSettingsChange({ ...textSettings, fontFamily: f.value })}
                        className={`flex-1 px-2 py-1.5 text-[10px] font-bold rounded-md transition-all ${textSettings.fontFamily === f.value ? 'bg-foreground text-background shadow-sm' : 'bg-accent/50 text-muted-foreground hover:bg-accent'}`}
                        style={{ fontFamily: f.value }}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <p className="text-[11px] font-semibold text-muted-foreground mb-2">Rang</p>
                  <div className="flex gap-1.5 flex-wrap">
                    <button className={`h-6 w-6 rounded-full border-2 transition-all hover:scale-110 ${textSettings.color === '' ? 'border-foreground scale-110 ring-2 ring-foreground/20' : 'border-muted-foreground/30'}`} style={{ background: 'linear-gradient(135deg, hsl(var(--foreground)) 50%, hsl(var(--accent)) 50%)' }} onClick={() => onTextSettingsChange({ ...textSettings, color: '' })} title="Avto" />
                    {PEN_COLORS.map(c => (
                      <button key={c} className={`h-6 w-6 rounded-full border-2 transition-all hover:scale-110 ${textSettings.color === c ? 'border-foreground scale-110 ring-2 ring-foreground/20' : c === '#ffffff' ? 'border-muted-foreground/30' : 'border-transparent'}`} style={{ background: c }} onClick={() => onTextSettingsChange({ ...textSettings, color: c })} />
                    ))}
                  </div>
                </div>
                <div className="flex items-center justify-between">
                  <p className="text-[11px] font-semibold text-muted-foreground">Fon</p>
                  <button
                    onClick={() => onTextSettingsChange({ ...textSettings, hasBg: !textSettings.hasBg })}
                    className={`px-3 py-1 text-[10px] font-bold rounded-md transition-all ${textSettings.hasBg ? 'bg-foreground text-background shadow-sm' : 'bg-accent/50 text-muted-foreground hover:bg-accent'}`}
                  >
                    {textSettings.hasBg ? 'HA' : 'YO\'Q'}
                  </button>
                </div>
              </div>
            </PopoverContent>
          </Popover>
        </Tooltip>
      </div>
    </TooltipProvider>
  );
}

function Divider() {
  return <div className="w-px h-6 bg-foreground/10 mx-1" />;
}

function ToolButton({ active, label, icon: Icon, onClick, disabled }: { active: boolean; label: string; icon: typeof MousePointer2; onClick?: () => void; disabled?: boolean }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button variant="ghost" size="icon" className={`h-9 w-9 rounded-lg transition-all ${active ? 'bg-accent text-accent-foreground shadow-sm' : 'hover:bg-accent/50'} ${disabled ? 'opacity-30 pointer-events-none' : ''}`} onClick={onClick} disabled={disabled}>
          <Icon className="h-4 w-4" />
        </Button>
      </TooltipTrigger>
      <TooltipContent side="top" className="text-xs font-medium">{label}</TooltipContent>
    </Tooltip>
  );
}
