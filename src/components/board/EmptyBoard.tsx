import { useBoardStore } from '@/stores/boardStore';

import { Button } from '@/components/ui/button';
import { Compass, FileText, YoutubeLogo } from "@phosphor-icons/react";

export function EmptyBoard() {
  const addWidget = useBoardStore(s => s.addWidget);

  return (
    <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-10">
      <div className="text-center max-w-md pointer-events-auto">
        <div className="h-12 w-12 bg-accent/20 flex items-center justify-center mx-auto mb-4 border-2 border-foreground">
          <Compass className="h-6 w-6 text-foreground" />
        </div>
        <h2 className="text-lg font-black text-foreground mb-1 uppercase">O'rganishni boshlang</h2>
        <p className="text-sm text-muted-foreground mb-6 leading-relaxed">
          Video qo'shing, eslatma yozing yoki vazifalar ro'yxatini yarating.
        </p>
        <div className="flex gap-3 justify-center">
          <Button variant="outline" size="sm" onClick={() => addWidget('youtube')} className="border-2 border-foreground font-bold uppercase text-xs">
            <YoutubeLogo className="h-4 w-4 mr-2" />
            YouTube
          </Button>
          <Button variant="outline" size="sm" onClick={() => addWidget('notes')} className="border-2 border-foreground font-bold uppercase text-xs">
            <FileText className="h-4 w-4 mr-2" />
            Eslatma
          </Button>
        </div>
      </div>
    </div>
  );
}
