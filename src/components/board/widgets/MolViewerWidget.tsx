import { useState, useRef, useEffect, useCallback } from 'react';
import { useBoardStore } from '@/stores/boardStore';

import { ScrollArea } from '@/components/ui/scroll-area';
import { ArrowCounterClockwise, ArrowsOut, Hexagon, MagnifyingGlass, X } from "@phosphor-icons/react";

// Popular molecules with PDB IDs
const PRESET_MOLECULES = [
  { label: 'Suv (H₂O)', pdb: '', smiles: 'O', cat: 'Oddiy' },
  { label: 'Etanol', pdb: '', smiles: 'CCO', cat: 'Oddiy' },
  { label: 'Glyukoza', pdb: '', smiles: 'OC[C@H]1OC(O)[C@H](O)[C@@H](O)[C@@H]1O', cat: 'Biologiya' },
  { label: 'Kofein', pdb: '', smiles: 'CN1C=NC2=C1C(=O)N(C(=O)N2C)C', cat: 'Oddiy' },
  { label: 'Aspirin', pdb: '', smiles: 'CC(=O)OC1=CC=CC=C1C(=O)O', cat: 'Dori' },
  { label: 'Insulin', pdb: '4INS', smiles: '', cat: 'Oqsil' },
  { label: 'Gemoglobin', pdb: '1A3N', smiles: '', cat: 'Oqsil' },
  { label: 'DNK (B-shakl)', pdb: '1BNA', smiles: '', cat: 'Biologiya' },
  { label: 'Mioglobin', pdb: '1MBN', smiles: '', cat: 'Oqsil' },
  { label: 'Lizosim', pdb: '1AKI', smiles: '', cat: 'Oqsil' },
  { label: 'Kollagen', pdb: '1BKV', smiles: '', cat: 'Oqsil' },
  { label: 'Penitsillin', pdb: '', smiles: 'CC1([C@@H](N2[C@H](S1)[C@@H](C2=O)NC(=O)CC3=CC=CC=C3)C(=O)O)C', cat: 'Dori' },
  { label: 'Xolesterol', pdb: '', smiles: 'C[C@H](CCCC(C)C)[C@H]1CC[C@@H]2[C@@]1(CC[C@H]3[C@H]2CC=C4[C@@]3(CC[C@@H](C4)O)C)C', cat: 'Biologiya' },
  { label: 'ATP', pdb: '', smiles: 'c1nc(c2c(n1)n(cn2)[C@H]3[C@@H]([C@@H]([C@H](O3)COP(=O)(O)OP(=O)(O)OP(=O)(O)O)O)O)N', cat: 'Biologiya' },
  { label: 'Benzol', pdb: '', smiles: 'c1ccccc1', cat: 'Oddiy' },
  { label: 'COVID Spike', pdb: '6VYB', smiles: '', cat: 'Virus' },
  { label: 'GFP', pdb: '1EMA', smiles: '', cat: 'Oqsil' },
  { label: 'Ibuprofen', pdb: '', smiles: 'CC(C)CC1=CC=C(C=C1)C(C)C(=O)O', cat: 'Dori' },
];

const CATEGORIES = ['Barchasi', ...new Set(PRESET_MOLECULES.map(m => m.cat))];

const STYLES = [
  { label: 'Stick', value: 'stick' },
  { label: 'Sphere', value: 'sphere' },
  { label: 'Cartoon', value: 'cartoon' },
  { label: 'Line', value: 'line' },
  { label: 'Cross', value: 'cross' },
];

export function MolViewerWidget({ widgetId }: { widgetId: string }) {
  const widgets = useBoardStore(s => s.widgets);
  const updateWidget = useBoardStore(s => s.updateWidget);
  const widget = widgets.find(w => w.id === widgetId);
  const savedMol = (widget?.config?.molecule as string) || '';
  const savedTitle = (widget?.config?.title as string) || '';
  const savedStyle = (widget?.config?.style as string) || 'stick';

  const [filter, setFilter] = useState('Barchasi');
  const [search, setSearch] = useState('');
  const [style, setStyle] = useState(savedStyle);
  const viewerRef = useRef<HTMLDivElement>(null);
  const viewerInstance = useRef<any>(null);
  const scriptLoaded = useRef(false);

  // Load 3Dmol.js
  useEffect(() => {
    if (scriptLoaded.current || !savedMol) return;
    if ((window as any).$3Dmol) { scriptLoaded.current = true; return; }
    const script = document.createElement('script');
    script.src = 'https://3dmol.org/build/3Dmol-min.js';
    script.onload = () => { scriptLoaded.current = true; };
    document.head.appendChild(script);
  }, [savedMol]);

  // Render molecule
  useEffect(() => {
    if (!savedMol || !viewerRef.current) return;

    const init = () => {
      const $3Dmol = (window as any).$3Dmol;
      if (!$3Dmol) { setTimeout(init, 200); return; }

      if (viewerInstance.current) {
        viewerInstance.current.clear();
      } else {
        viewerRef.current!.innerHTML = '';
        viewerInstance.current = $3Dmol.createViewer(viewerRef.current, {
          backgroundColor: 'white',
          antialias: true,
        });
      }

      const viewer = viewerInstance.current;
      const mol = savedMol;

      // Check if it's a PDB ID (4 chars) or SMILES
      if (/^[A-Za-z0-9]{4}$/.test(mol)) {
        // PDB
        $3Dmol.download(`pdb:${mol}`, viewer, { multimodel: true, frames: true }, () => {
          applyStyle(viewer, style);
          viewer.zoomTo();
          viewer.render();
        });
      } else {
        // SMILES — use pubchem SDF via 3Dmol
        const url = `https://pubchem.ncbi.nlm.nih.gov/rest/pug/compound/smiles/${encodeURIComponent(mol)}/SDF?record_type=3d`;
        fetch(url)
          .then(r => r.text())
          .then(sdf => {
            viewer.addModel(sdf, 'sdf');
            applyStyle(viewer, style);
            viewer.zoomTo();
            viewer.render();
          })
          .catch(() => {
            // Fallback: try 2D
            const url2d = `https://pubchem.ncbi.nlm.nih.gov/rest/pug/compound/smiles/${encodeURIComponent(mol)}/SDF`;
            fetch(url2d).then(r => r.text()).then(sdf => {
              viewer.addModel(sdf, 'sdf');
              applyStyle(viewer, style);
              viewer.zoomTo();
              viewer.render();
            }).catch(() => {});
          });
      }
    };

    init();
  }, [savedMol, style]);

  const applyStyle = (viewer: any, s: string) => {
    viewer.setStyle({}, {});
    switch (s) {
      case 'sphere': viewer.setStyle({}, { sphere: { scale: 0.3 }, stick: { radius: 0.15 } }); break;
      case 'cartoon': viewer.setStyle({}, { cartoon: { color: 'spectrum' } }); break;
      case 'line': viewer.setStyle({}, { line: {} }); break;
      case 'cross': viewer.setStyle({}, { cross: { linewidth: 2 } }); break;
      default: viewer.setStyle({}, { stick: { radius: 0.15 }, sphere: { scale: 0.25 } }); break;
    }
  };

  const selectMolecule = useCallback((mol: string, title: string) => {
    updateWidget(widgetId, { config: { ...widget?.config, molecule: mol, title, style } });
  }, [widget, widgetId, updateWidget, style]);

  const changeStyle = useCallback((s: string) => {
    setStyle(s);
    updateWidget(widgetId, { config: { ...widget?.config, style: s } });
  }, [widget, widgetId, updateWidget]);

  const clearMol = () => {
    if (viewerInstance.current) { viewerInstance.current.clear(); viewerInstance.current = null; }
    updateWidget(widgetId, { config: { ...widget?.config, molecule: '', title: '' } });
  };

  const filtered = PRESET_MOLECULES.filter(m => {
    if (filter !== 'Barchasi' && m.cat !== filter) return false;
    if (search.trim() && !m.label.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  // Viewer mode
  if (savedMol) {
    return (
      <div className="flex flex-col h-full w-full bg-background">
        <div className="flex items-center gap-1 px-2 py-1.5 border-b border-border shrink-0 bg-accent/10">
          <Hexagon className="h-3.5 w-3.5 text-primary shrink-0" />
          <span className="text-[11px] font-bold text-foreground truncate flex-1">{savedTitle || savedMol}</span>
          <div className="flex items-center gap-0.5 shrink-0">
            {STYLES.map(s => (
              <button key={s.value} onClick={() => changeStyle(s.value)}
                className={`px-1.5 py-0.5 rounded text-[9px] font-bold transition-all ${
                  style === s.value ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:bg-accent'
                }`}>
                {s.label}
              </button>
            ))}
          </div>
          <button onClick={() => {
            if (viewerInstance.current) { viewerInstance.current.zoomTo(); viewerInstance.current.render(); }
          }} className="p-1 hover:bg-accent rounded transition-colors">
            <ArrowsOut className="h-3 w-3" />
          </button>
          <button onClick={clearMol} className="p-1 hover:bg-accent rounded transition-colors text-destructive">
            <X className="h-3 w-3" />
          </button>
        </div>
        <div ref={viewerRef} className="flex-1 min-h-0 w-full" style={{ position: 'relative' }} />
      </div>
    );
  }

  // Landing
  return (
    <div className="flex flex-col h-full w-full bg-background">
      <div className="flex flex-col items-center pt-4 pb-2 px-4 shrink-0">
        <div className="h-11 w-11 rounded-xl bg-gradient-to-br from-primary/20 to-primary/5 flex items-center justify-center mb-1.5">
          <Hexagon className="h-5 w-5 text-primary" />
        </div>
        <h3 className="font-black text-sm uppercase tracking-wide">3D Molekula</h3>
        <p className="text-[11px] text-muted-foreground mt-0.5">Molekulalarni 3D da aylantiring</p>
      </div>

      <div className="px-3 pb-1.5 shrink-0">
        <div className="relative">
          <MagnifyingGlass className="h-3 w-3 absolute left-2 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Molekula qidiring..."
            className="w-full h-7 pl-7 pr-2 text-xs bg-accent/20 border border-foreground/10 rounded-md focus:outline-none focus:border-primary" />
        </div>
      </div>

      <div className="flex gap-1 px-3 pb-2 flex-wrap shrink-0">
        {CATEGORIES.map(c => (
          <button key={c} onClick={() => setFilter(c)}
            className={`px-2 py-0.5 rounded text-[10px] font-bold transition-all ${filter === c ? 'bg-primary text-primary-foreground' : 'bg-accent/30 text-muted-foreground hover:bg-accent/50'}`}>
            {c}
          </button>
        ))}
      </div>

      <ScrollArea className="flex-1 min-h-0">
        <div className="px-3 pb-3 grid grid-cols-2 gap-1.5">
          {filtered.map(mol => (
            <button key={mol.label} onClick={() => selectMolecule(mol.pdb || mol.smiles, mol.label)}
              className="flex items-center gap-2 p-2.5 rounded-lg border border-foreground/8 hover:border-foreground/25 hover:bg-accent/30 transition-all text-left">
              <Hexagon className="h-4 w-4 text-foreground/50 shrink-0" />
              <div className="min-w-0">
                <p className="text-[11px] font-bold text-foreground truncate">{mol.label}</p>
                <p className="text-[9px] text-muted-foreground">{mol.cat}</p>
              </div>
            </button>
          ))}
        </div>
      </ScrollArea>
    </div>
  );
}
