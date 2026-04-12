
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Slider } from '@/components/ui/slider';
import { ShapeType } from '@/types/board';
import { useRef, useState, useCallback, useEffect } from 'react';
import { useBoardStore } from '@/stores/boardStore';
import { ArrowRight, ArrowUTurnLeft, ArrowUTurnRight, ArrowsIn, ArrowsOut, Circle, Cursor, Diamond, Eraser, Hand, Hexagon, Minus, Note, Pen, Square, Star, TextT, Trash, Triangle } from "@phosphor-icons/react";

// Detect large screens (e-boards, interactive displays)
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
  { id: 'arrow', icon: ArrowRight, label: 'Strelka' },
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
  classroomMode?: boolean;
}

export function CanvasToolbar({ activeTool, onToolChange, penSettings, onPenSettingsChange, shapeSettings, onShapeSettingsChange, textSettings, onTextSettingsChange, onClearDrawings, canUndo, canRedo, onUndo, onRedo, classroomMode = false }: CanvasToolbarProps) {
  const ActiveShapeIcon = SHAPE_TYPES.find(s => s.id === shapeSettings.shapeType)?.icon ?? Square;

  // Long-press clear for classroom mode
  const clearTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [clearProgress, setClearProgress] = useState(false);

  const handleClearDown = useCallback(() => {
    if (!onClearDrawings) return;
    if (!classroomMode) {
      onClearDrawings();
      return;
    }
    setClearProgress(true);
    clearTimerRef.current = setTimeout(() => {
      onClearDrawings();
      setClearProgress(false);
    }, 800);
  }, [classroomMode, onClearDrawings]);

  const handleClearUp = useCallback(() => {
    if (clearTimerRef.current) {
      clearTimeout(clearTimerRef.current);
      clearTimerRef.current = null;
    }
    setClearProgress(false);
  }, []);

  // Compact mode for classroom — smaller, less distracting
  const compact = useBoardStore(s => s.compactUI);
  const toggleCompactUI = useBoardStore(s => s.toggleCompactUI);
  const isLargeScreen = useIsLargeScreen();

  // Classroom mode sizes — compact shrinks to near-default size
  // Large screen (e-board) auto-scales up even in default mode
  const cm = classroomMode;
  const isCompact = cm && compact;
  const lg = !cm && isLargeScreen; // large screen in default mode
  const btnClass = isCompact ? 'h-9 w-9 rounded-lg' : cm ? 'h-14 w-14 rounded-xl' : lg ? 'h-12 w-12 rounded-xl' : 'h-9 w-9 rounded-lg';
  const iconClass = isCompact ? 'h-4 w-4' : cm ? 'h-7 w-7' : lg ? 'h-6 w-6' : 'h-4 w-4';
  const colorSize = isCompact ? 'h-6 w-6' : cm ? 'h-10 w-10' : lg ? 'h-8 w-8' : 'h-6 w-6';
  const colorDotSize = isCompact ? 'h-2.5 w-2.5' : cm ? 'h-4 w-4' : lg ? 'h-3.5 w-3.5' : 'h-2.5 w-2.5';

  return (
    <TooltipProvider delayDuration={150}>
      <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-50 flex flex-col items-center gap-2">
        
        {/* Quick color strip — always visible in classroom mode when pen is active */}
        {cm && !compact && (activeTool === 'pen' || activeTool === 'shape') && (
          <div className="flex items-center gap-2 bg-background/95 backdrop-blur-xl border border-foreground/15 shadow-2xl rounded-xl p-2"
            style={{ boxShadow: '0 8px 32px -8px rgba(0,0,0,0.25)' }}>
            {PEN_COLORS.map(c => (
              <button
                key={c}
                className={`${colorSize} rounded-full border-3 transition-all hover:scale-110 ${
                  (activeTool === 'pen' ? penSettings.color : shapeSettings.color) === c 
                    ? 'border-foreground scale-110 ring-2 ring-foreground/30' 
                    : c === '#ffffff' ? 'border-muted-foreground/30' : 'border-transparent'
                }`}
                style={{ background: c }}
                onClick={() => {
                  if (activeTool === 'pen') onPenSettingsChange({ ...penSettings, color: c });
                  else onShapeSettingsChange({ ...shapeSettings, color: c });
                }}
              />
            ))}
            {/* Pen size quick indicator */}
            <div className="w-px h-8 bg-foreground/10 mx-1" />
            <div className="flex items-center gap-2 min-w-[120px]">
              <Slider
                value={[activeTool === 'pen' ? penSettings.size : shapeSettings.strokeWidth]}
                onValueChange={([v]) => {
                  if (activeTool === 'pen') onPenSettingsChange({ ...penSettings, size: v });
                  else onShapeSettingsChange({ ...shapeSettings, strokeWidth: v });
                }}
                min={cm ? 2 : 1}
                max={activeTool === 'pen' ? 24 : 12}
                step={1}
                className="flex-1"
              />
              <span className="text-sm font-bold text-muted-foreground min-w-[28px] text-center">
                {activeTool === 'pen' ? penSettings.size : shapeSettings.strokeWidth}
              </span>
            </div>
          </div>
        )}

        {/* Main toolbar */}
        <div className={`flex items-center gap-0 bg-background/95 backdrop-blur-xl border border-foreground/15 shadow-2xl rounded-xl ${isCompact ? 'p-1' : cm ? 'p-2 gap-1' : 'p-1'}`}
          style={{ boxShadow: '0 8px 32px -8px rgba(0,0,0,0.25), 0 0 0 1px rgba(0,0,0,0.05)' }}>
          
          {/* Undo / Redo */}
          <ToolButton active={false} label="Orqaga (Ctrl+Z)" icon={ArrowUTurnLeft} onClick={onUndo} disabled={!canUndo} cm={cm} btnClass={btnClass} iconClass={iconClass} />
          <ToolButton active={false} label="Oldinga (Ctrl+Y)" icon={ArrowUTurnRight} onClick={onRedo} disabled={!canRedo} cm={cm} btnClass={btnClass} iconClass={iconClass} />

          <Divider cm={cm} />

          {/* Core tools */}
          <ToolButton active={activeTool === 'select'} label="Tanlash (V)" icon={Cursor} onClick={() => onToolChange('select')} cm={cm} btnClass={btnClass} iconClass={iconClass} />
          <ToolButton active={activeTool === 'hand'} label="Qo'l (H / Bo'sh joy)" icon={Hand} onClick={() => onToolChange('hand')} cm={cm} btnClass={btnClass} iconClass={iconClass} />

          <Divider cm={cm} />

          {/* Drawing tools */}
          {cm ? (
            // In classroom mode — pen button directly switches, no popover needed (color strip is above)
            <ToolButton active={activeTool === 'pen'} label="Qalam (P)" icon={Pen} onClick={() => onToolChange('pen')} cm={cm} btnClass={btnClass} iconClass={iconClass} dotColor={penSettings.color} dotSize={colorDotSize} />
          ) : (
            <Tooltip>
              <Popover>
                <TooltipTrigger asChild>
                  <PopoverTrigger asChild>
                    <Button variant="ghost" size="icon" className={`${btnClass} relative transition-all ${activeTool === 'pen' ? 'bg-accent text-accent-foreground shadow-sm' : 'hover:bg-accent/50'}`} onClick={() => onToolChange('pen')}>
                      <Pen className={iconClass} />
                      <span className={`absolute bottom-0.5 right-0.5 ${colorDotSize} rounded-full border-2 border-background shadow-sm`} style={{ background: penSettings.color }} />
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
                        <Trash className="h-3 w-3" />
                        Hammasini o'chirish
                      </Button>
                    )}
                  </div>
                </PopoverContent>
              </Popover>
            </Tooltip>
          )}

          {/* Shape */}
          {cm ? (
            <ToolButton active={activeTool === 'shape'} label="Shakllar (R)" icon={ActiveShapeIcon} onClick={() => onToolChange('shape')} cm={cm} btnClass={btnClass} iconClass={iconClass} dotColor={shapeSettings.color} dotSize={colorDotSize} />
          ) : (
            <Tooltip>
              <Popover>
                <TooltipTrigger asChild>
                  <PopoverTrigger asChild>
                    <Button variant="ghost" size="icon" className={`${btnClass} relative transition-all ${activeTool === 'shape' ? 'bg-accent text-accent-foreground shadow-sm' : 'hover:bg-accent/50'}`} onClick={() => onToolChange('shape')}>
                      <ActiveShapeIcon className={iconClass} />
                      <span className={`absolute bottom-0.5 right-0.5 ${colorDotSize} rounded-full border-2 border-background shadow-sm`} style={{ background: shapeSettings.color }} />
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
          )}

          <ToolButton active={activeTool === 'eraser'} label="O'chirg'ich (E)" icon={Eraser} onClick={() => onToolChange('eraser')} cm={cm} btnClass={btnClass} iconClass={iconClass} />
          <ToolButton active={activeTool === 'laser'} label="Lazer (L)" icon={Cursor} onClick={() => onToolChange('laser')} cm={cm} btnClass={btnClass} iconClass={iconClass} />

          <Divider cm={cm} />

          {/* Placement tools */}
          <ToolButton active={activeTool === 'sticky-note'} label="Stiker (S)" icon={Note} onClick={() => onToolChange('sticky-note')} cm={cm} btnClass={btnClass} iconClass={iconClass} />

          {/* Text with settings — simplified in classroom mode */}
          {cm ? (
            <ToolButton active={activeTool === 'text'} label="Matn (T)" icon={TextT} onClick={() => onToolChange('text')} cm={cm} btnClass={btnClass} iconClass={iconClass} />
          ) : (
            <Tooltip>
              <Popover>
                <TooltipTrigger asChild>
                  <PopoverTrigger asChild>
                    <Button variant="ghost" size="icon" className={`${btnClass} relative transition-all ${activeTool === 'text' ? 'bg-accent text-accent-foreground shadow-sm' : 'hover:bg-accent/50'}`} onClick={() => onToolChange('text')}>
                      <TextT className={iconClass} />
                      {textSettings.color && <span className={`absolute bottom-0.5 right-0.5 ${colorDotSize} rounded-full border-2 border-background shadow-sm`} style={{ background: textSettings.color }} />}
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
          )}

          {/* Classroom mode: prominent clear button */}
          {cm && onClearDrawings && (
            <>
              <Divider cm={cm} />
              <Tooltip>
                <TooltipTrigger asChild>
                  <button
                    className={`${btnClass} flex items-center justify-center transition-all rounded-xl border-2 ${clearProgress ? 'border-destructive bg-destructive/20 scale-95' : 'border-destructive/50 hover:border-destructive hover:bg-destructive/10'}`}
                    onPointerDown={handleClearDown}
                    onPointerUp={handleClearUp}
                    onPointerLeave={handleClearUp}
                  >
                    <Trash className={`${iconClass} text-destructive`} />
                  </button>
                </TooltipTrigger>
                <TooltipContent side="top" className="text-xs font-medium">
                  {cm ? "Tozalash (bosib turing)" : "Tozalash"}
                </TooltipContent>
              </Tooltip>
            </>
          )}

          {/* Compact toggle — classroom only */}
          {cm && (
            <>
              <Divider cm={cm} />
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button variant="ghost" size="icon" className={`${btnClass} transition-all hover:bg-accent/50`} onClick={toggleCompactUI}>
                    {compact ? <ArrowsOut className={iconClass} /> : <ArrowsIn className={iconClass} />}
                  </Button>
                </TooltipTrigger>
                <TooltipContent side="top" className={`font-medium ${isCompact ? 'text-xs' : 'text-sm'}`}>
                  {compact ? 'Kattalashtirish' : 'Kichiklashtirish'}
                </TooltipContent>
              </Tooltip>
            </>
          )}
        </div>
      </div>
    </TooltipProvider>
  );
}

function Divider({ cm = false }: { cm?: boolean }) {
  return <div className={`w-px ${cm ? 'h-10' : 'h-6'} bg-foreground/10 mx-1`} />;
}

function ToolButton({ active, label, icon: Icon, onClick, disabled, cm = false, btnClass, iconClass, dotColor, dotSize }: { 
  active: boolean; label: string; icon: typeof Cursor; onClick?: () => void; disabled?: boolean;
  cm?: boolean; btnClass: string; iconClass: string; dotColor?: string; dotSize?: string;
}) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button variant="ghost" size="icon" className={`${btnClass} relative transition-all ${active ? 'bg-accent text-accent-foreground shadow-sm' : 'hover:bg-accent/50'} ${disabled ? 'opacity-30 pointer-events-none' : ''}`} onClick={onClick} disabled={disabled}>
          <Icon className={iconClass} />
          {dotColor && dotSize && (
            <span className={`absolute bottom-0.5 right-0.5 ${dotSize} rounded-full border-2 border-background shadow-sm`} style={{ background: dotColor }} />
          )}
        </Button>
      </TooltipTrigger>
      <TooltipContent side="top" className={`font-medium ${cm ? 'text-sm' : 'text-xs'}`}>{label}</TooltipContent>
    </Tooltip>
  );
}
