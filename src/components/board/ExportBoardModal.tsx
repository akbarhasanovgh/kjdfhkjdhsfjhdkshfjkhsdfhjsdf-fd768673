import { useState } from 'react';
import { Download, Loader2 } from 'lucide-react';
import { exportBoardAsPng, downloadBlob } from '@/lib/boardExport';
import { useBoardStore } from '@/stores/boardStore';
import { toast } from 'sonner';

interface ExportBoardModalProps {
  onExport: () => void;
  exporting: boolean;
}

export function useExportBoard() {
  const [exporting, setExporting] = useState(false);
  const activeBoardId = useBoardStore(s => s.activeBoardId);
  const boards = useBoardStore(s => s.boards);

  const handleExport = async () => {
    if (!activeBoardId || exporting) return;
    setExporting(true);
    try {
      const board = boards.find(b => b.id === activeBoardId);
      const blob = await exportBoardAsPng(activeBoardId);
      if (!blob || blob.size === 0) {
        toast.error("Eksport uchun chizma topilmadi.");
        return;
      }
      const name = `${board?.title || 'board'}-${Date.now()}.png`;
      downloadBlob(blob, name);
      toast.success("Rasm yuklandi!");
    } catch (e) {
      console.error('Export failed:', e);
      toast.error("Eksportda xatolik yuz berdi.");
    } finally {
      setExporting(false);
    }
  };

  return { handleExport, exporting };
}
