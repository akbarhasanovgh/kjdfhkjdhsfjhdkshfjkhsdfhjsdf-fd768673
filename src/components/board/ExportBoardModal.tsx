import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Download, Image, FileText, Loader2 } from 'lucide-react';
import { exportBoard, downloadBlob, ExportOptions } from '@/lib/boardExport';
import { useBoardStore } from '@/stores/boardStore';
import { toast } from 'sonner';

interface ExportBoardModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function ExportBoardModal({ open, onOpenChange }: ExportBoardModalProps) {
  const activeBoardId = useBoardStore(s => s.activeBoardId);
  const boards = useBoardStore(s => s.boards);
  const board = boards.find(b => b.id === activeBoardId);

  const [format, setFormat] = useState<'png' | 'jpeg' | 'pdf'>('png');
  const [includeDrawings, setIncludeDrawings] = useState(true);
  const [includeWidgets, setIncludeWidgets] = useState(false);
  const [quality, setQuality] = useState<string>('2');
  const [withBranding, setWithBranding] = useState(true);
  const [pages, setPages] = useState<'current' | 'all'>('current');
  const [exporting, setExporting] = useState(false);

  const totalPages = board?.pages?.length || 0;

  const handleExport = async () => {
    if (!activeBoardId) return;
    setExporting(true);

    try {
      const options: ExportOptions = {
        format,
        includeDrawings,
        includeWidgets,
        exportArea: 'all',
        quality: parseInt(quality),
        withBranding,
        pages,
      };

      if (format === 'pdf') {
        // PDF uses print dialog
        await exportBoard(activeBoardId, options);
        toast.success("PDF tayyor! Print dialog ochildi.");
      } else {
        const blob = await exportBoard(activeBoardId, options);
        if (!blob || blob.size === 0) {
          toast.error("Eksport uchun kontent topilmadi.");
          return;
        }
        const ext = format === 'png' ? 'png' : 'jpg';
        const name = `${board?.title || 'board'}-${Date.now()}.${ext}`;
        downloadBlob(blob, name);
        toast.success("Rasm yuklandi!");
      }

      onOpenChange(false);
    } catch (e) {
      console.error('Export failed:', e);
      toast.error("Eksportda xatolik yuz berdi.");
    } finally {
      setExporting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 font-black uppercase text-sm tracking-wide">
            <Download className="h-4 w-4" />
            Doskani eksport qilish
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-5 py-2">
          {/* Format */}
          <div className="space-y-2">
            <Label className="text-xs font-bold uppercase tracking-wide text-muted-foreground">Format</Label>
            <div className="flex gap-2">
              {[
                { value: 'png' as const, label: 'PNG', icon: Image, desc: 'Yuqori sifat, shaffof fon' },
                { value: 'jpeg' as const, label: 'JPEG', icon: Image, desc: 'Kichik hajm' },
                { value: 'pdf' as const, label: 'PDF', icon: FileText, desc: 'Chop etish uchun' },
              ].map(f => (
                <button
                  key={f.value}
                  onClick={() => setFormat(f.value)}
                  className={`flex-1 p-3 border-2 transition-all text-left ${
                    format === f.value
                      ? 'border-primary bg-primary/5'
                      : 'border-border hover:border-foreground/30'
                  }`}
                >
                  <div className="flex items-center gap-1.5 mb-1">
                    <f.icon className="h-3.5 w-3.5" />
                    <span className="font-bold text-xs">{f.label}</span>
                  </div>
                  <span className="text-[10px] text-muted-foreground">{f.desc}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Content selection */}
          <div className="space-y-3">
            <Label className="text-xs font-bold uppercase tracking-wide text-muted-foreground">Kontent</Label>
            
            <div className="flex items-center justify-between">
              <div>
                <span className="text-sm font-medium">Chizmalar va shakllar</span>
                <p className="text-xs text-muted-foreground">Qalam, shakl, matn chizmalari</p>
              </div>
              <Switch checked={includeDrawings} onCheckedChange={setIncludeDrawings} />
            </div>

            <div className="flex items-center justify-between">
              <div>
                <span className="text-sm font-medium">Vidjetlar</span>
                <p className="text-xs text-muted-foreground">YouTube, Notes, Tasks va boshqalar</p>
              </div>
              <Switch checked={includeWidgets} onCheckedChange={setIncludeWidgets} />
            </div>
          </div>

          {/* Quality */}
          <div className="space-y-2">
            <Label className="text-xs font-bold uppercase tracking-wide text-muted-foreground">Sifat</Label>
            <Select value={quality} onValueChange={setQuality}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="1">Oddiy (1.5x)</SelectItem>
                <SelectItem value="2">Yuqori (2x) ⭐</SelectItem>
                <SelectItem value="3">Ultra (3x) — katta fayl</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Pages */}
          {totalPages > 1 && (
            <div className="space-y-2">
              <Label className="text-xs font-bold uppercase tracking-wide text-muted-foreground">Sahifalar</Label>
              <Select value={pages} onValueChange={(v) => setPages(v as 'current' | 'all')}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="current">Joriy sahifa</SelectItem>
                  <SelectItem value="all">Barcha sahifalar ({totalPages} ta)</SelectItem>
                </SelectContent>
              </Select>
            </div>
          )}

          {/* Branding */}
          <div className="flex items-center justify-between">
            <div>
              <span className="text-sm font-medium">EduPath branding</span>
              <p className="text-xs text-muted-foreground">Logo va edupath.uz pastda ko'rinadi</p>
            </div>
            <Switch checked={withBranding} onCheckedChange={setWithBranding} />
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={exporting}>
            Bekor qilish
          </Button>
          <Button 
            onClick={handleExport} 
            disabled={exporting || (!includeDrawings && !includeWidgets)}
            className="bg-foreground text-background hover:bg-foreground/80 font-bold uppercase"
          >
            {exporting ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Eksport...
              </>
            ) : (
              <>
                <Download className="h-4 w-4 mr-2" />
                Eksport
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
