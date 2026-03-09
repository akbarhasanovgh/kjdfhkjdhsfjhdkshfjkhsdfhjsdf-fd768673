import { useState, useMemo } from 'react';
import { useBoardStore } from '@/stores/boardStore';
import { Search, ArrowLeft, ExternalLink, Atom } from 'lucide-react';

interface PhETSim {
  name: string;
  id: string;
  category: string;
  description: string;
}

const PHET_SIMS: PhETSim[] = [
  // Physics
  { name: 'Forces and Motion: Basics', id: 'forces-and-motion-basics', category: 'Fizika', description: 'Kuchlar va harakat asoslari' },
  { name: 'Energy Skate Park', id: 'energy-skate-park-basics', category: 'Fizika', description: 'Energiya saqlanish qonuni' },
  { name: 'Gravity and Orbits', id: 'gravity-and-orbits', category: 'Fizika', description: 'Gravitatsiya va orbitalar' },
  { name: 'Projectile Motion', id: 'projectile-motion', category: 'Fizika', description: 'Otilgan jism harakati' },
  { name: 'Wave on a String', id: 'wave-on-a-string', category: 'Fizika', description: "To'lqin simulyatsiyasi" },
  { name: 'Pendulum Lab', id: 'pendulum-lab', category: 'Fizika', description: "Mayatnik laboratoriyasi" },
  { name: 'Friction', id: 'friction', category: 'Fizika', description: 'Ishqalanish kuchi' },
  { name: "Hooke's Law", id: 'hookes-law', category: 'Fizika', description: "Guk qonuni — prujina" },
  { name: 'Masses and Springs', id: 'masses-and-springs', category: 'Fizika', description: "Og'irlik va prujinalar" },
  { name: 'Gravity Force Lab', id: 'gravity-force-lab', category: 'Fizika', description: "Gravitatsiya kuchi laboratoriyasi" },
  { name: 'Balancing Act', id: 'balancing-act', category: 'Fizika', description: "Muvozanat — richaglar" },
  { name: 'Collision Lab', id: 'collision-lab', category: 'Fizika', description: "To'qnashuv laboratoriyasi" },
  { name: 'Fluid Pressure and Flow', id: 'fluid-pressure-and-flow', category: 'Fizika', description: "Suyuqlik bosimi va oqimi" },
  { name: 'Wave Interference', id: 'wave-interference', category: 'Fizika', description: "To'lqin interferensiyasi" },
  // Electricity
  { name: 'Circuit Construction Kit: DC', id: 'circuit-construction-kit-dc', category: 'Elektr', description: "O'zgarmas tok zanjirlari" },
  { name: 'Circuit Construction Kit: AC', id: 'circuit-construction-kit-ac', category: 'Elektr', description: "O'zgaruvchan tok zanjirlari" },
  { name: "Ohm's Law", id: 'ohms-law', category: 'Elektr', description: "Om qonuni" },
  { name: "Coulomb's Law", id: 'coulombs-law', category: 'Elektr', description: "Kulon qonuni" },
  { name: "Faraday's Law", id: 'faradays-law', category: 'Elektr', description: "Faradey qonuni" },
  { name: 'Charges and Fields', id: 'charges-and-fields', category: 'Elektr', description: "Zaryadlar va maydonlar" },
  { name: 'Capacitor Lab', id: 'capacitor-lab-basics', category: 'Elektr', description: "Kondensator laboratoriyasi" },
  { name: 'Resistance in a Wire', id: 'resistance-in-a-wire', category: 'Elektr', description: "Simda qarshilik" },
  // Chemistry
  { name: 'Build an Atom', id: 'build-an-atom', category: 'Kimyo', description: "Atom tuzing" },
  { name: 'Balancing Chemical Equations', id: 'balancing-chemical-equations', category: 'Kimyo', description: "Kimyoviy tenglamalar" },
  { name: 'Molecule Shapes', id: 'molecule-shapes', category: 'Kimyo', description: "Molekula shakllari" },
  { name: 'Reactants Products and Leftovers', id: 'reactants-products-and-leftovers', category: 'Kimyo', description: "Reaktivlar va mahsulotlar" },
  { name: 'States of Matter', id: 'states-of-matter', category: 'Kimyo', description: "Moddaning holatlari" },
  { name: 'pH Scale', id: 'ph-scale', category: 'Kimyo', description: "pH shkala — kislota va asos" },
  { name: 'Concentration', id: 'concentration', category: 'Kimyo', description: "Eritma konsentratsiyasi" },
  { name: 'Isotopes and Atomic Mass', id: 'isotopes-and-atomic-mass', category: 'Kimyo', description: "Izotoplar va atom massasi" },
  { name: 'Gas Properties', id: 'gas-properties', category: 'Kimyo', description: "Gaz xossalari" },
  // Math
  { name: 'Graphing Lines', id: 'graphing-lines', category: 'Matematika', description: "Chiziqli funksiyalar grafigi" },
  { name: 'Graphing Quadratics', id: 'graphing-quadratics', category: 'Matematika', description: "Kvadrat funksiya grafigi" },
  { name: 'Graphing Slope-Intercept', id: 'graphing-slope-intercept', category: 'Matematika', description: "Og'ish va kesishish" },
  { name: 'Area Builder', id: 'area-builder', category: 'Matematika', description: "Yuza hisoblash" },
  { name: 'Fraction Matcher', id: 'fraction-matcher', category: 'Matematika', description: "Kasrlar moslashtirish" },
  { name: 'Equality Explorer', id: 'equality-explorer', category: 'Matematika', description: "Tenglamalar tadqiqoti" },
  { name: 'Function Builder', id: 'function-builder', category: 'Matematika', description: "Funksiya yaratish" },
  { name: 'Number Line', id: 'number-line-integers', category: 'Matematika', description: "Sonlar chizig'i" },
  { name: 'Vector Addition', id: 'vector-addition', category: 'Matematika', description: "Vektorlar qo'shish" },
  { name: 'Curve Fitting', id: 'curve-fitting', category: 'Matematika', description: "Egri chiziq moslash" },
  // Biology / Earth Science
  { name: 'Natural Selection', id: 'natural-selection', category: 'Biologiya', description: "Tabiiy tanlanish" },
  { name: 'Gene Expression Essentials', id: 'gene-expression-essentials', category: 'Biologiya', description: "Gen ifodasi" },
  { name: 'Greenhouse Effect', id: 'greenhouse-effect', category: 'Biologiya', description: "Issiqxona effekti" },
  { name: 'Color Vision', id: 'color-vision', category: 'Biologiya', description: "Rang ko'rish" },
  // Light & Waves
  { name: 'Bending Light', id: 'bending-light', category: 'Optika', description: "Yorug'lik sinishi" },
  { name: 'Geometric Optics', id: 'geometric-optics', category: 'Optika', description: "Geometrik optika" },
  { name: 'Blackbody Spectrum', id: 'blackbody-spectrum', category: 'Optika', description: "Qora jism nurlanishi" },
  // Nuclear
  { name: 'Alpha Decay', id: 'alpha-decay', category: 'Yadro', description: "Alfa parchalanish" },
  { name: 'Beta Decay', id: 'beta-decay', category: 'Yadro', description: "Beta parchalanish" },
];

const CATEGORIES = ['Hammasi', ...Array.from(new Set(PHET_SIMS.map(s => s.category)))];

export function PhETWidget({ widgetId }: { widgetId: string }) {
  const widget = useBoardStore(s => s.widgets.find(w => w.id === widgetId));
  const updateWidget = useBoardStore(s => s.updateWidget);
  const [search, setSearch] = useState('');
  const [activeCategory, setActiveCategory] = useState('Hammasi');

  const activeSim = widget?.config?.simId as string | undefined;

  const filtered = useMemo(() => {
    return PHET_SIMS.filter(s => {
      const matchesCategory = activeCategory === 'Hammasi' || s.category === activeCategory;
      const matchesSearch = !search || s.name.toLowerCase().includes(search.toLowerCase()) || s.description.toLowerCase().includes(search.toLowerCase());
      return matchesCategory && matchesSearch;
    });
  }, [search, activeCategory]);

  const openSim = (simId: string) => {
    updateWidget(widgetId, { config: { ...widget?.config, simId } });
  };

  const goBack = () => {
    updateWidget(widgetId, { config: { ...widget?.config, simId: undefined } });
  };

  if (activeSim) {
    const sim = PHET_SIMS.find(s => s.id === activeSim);
    return (
      <div className="flex flex-col h-full">
        <div className="flex items-center gap-2 p-2 border-b border-border bg-muted/30 shrink-0">
          <button onClick={goBack} className="p-1 hover:bg-secondary rounded transition-colors">
            <ArrowLeft className="h-4 w-4" />
          </button>
          <span className="text-xs font-bold truncate flex-1">{sim?.name || activeSim}</span>
          <a
            href={`https://phet.colorado.edu/sims/html/${activeSim}/latest/${activeSim}_en.html`}
            target="_blank"
            rel="noopener noreferrer"
            className="p-1 hover:bg-secondary rounded transition-colors"
          >
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>
        <div className="flex-1 min-h-0">
          <iframe
            src={`https://phet.colorado.edu/sims/html/${activeSim}/latest/${activeSim}_en.html`}
            className="w-full h-full border-0"
            allow="fullscreen"
            title={sim?.name || 'PhET Simulation'}
          />
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full">
      {/* Search */}
      <div className="p-2 border-b border-border shrink-0">
        <div className="relative">
          <Search className="absolute left-2 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Simulyatsiya qidiring..."
            className="w-full h-8 pl-7 pr-2 text-xs border-2 border-foreground/20 bg-background text-foreground focus:outline-none focus:border-foreground placeholder:text-muted-foreground"
          />
        </div>
      </div>

      {/* Categories */}
      <div className="flex gap-1 p-2 overflow-x-auto border-b border-border shrink-0">
        {CATEGORIES.map(cat => (
          <button
            key={cat}
            onClick={() => setActiveCategory(cat)}
            className={`px-2 py-1 text-[10px] font-bold whitespace-nowrap border transition-colors ${
              activeCategory === cat
                ? 'bg-foreground text-background border-foreground'
                : 'bg-transparent text-foreground border-foreground/20 hover:border-foreground'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Simulation List */}
      <div className="flex-1 overflow-y-auto min-h-0">
        <div className="grid grid-cols-1 gap-1 p-2">
          {filtered.map(sim => (
            <button
              key={sim.id}
              onClick={() => openSim(sim.id)}
              className="flex items-center gap-2.5 p-2.5 text-left border border-foreground/10 hover:border-foreground hover:bg-secondary/50 transition-all group"
            >
              <div className="shrink-0 w-8 h-8 flex items-center justify-center bg-primary/10 border border-primary/20">
                <Atom className="h-4 w-4 text-primary" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-xs font-bold truncate group-hover:text-primary transition-colors">{sim.name}</div>
                <div className="text-[10px] text-muted-foreground truncate">{sim.description}</div>
              </div>
              <span className="text-[9px] text-muted-foreground bg-muted px-1.5 py-0.5 shrink-0">{sim.category}</span>
            </button>
          ))}
          {filtered.length === 0 && (
            <p className="text-xs text-muted-foreground text-center py-8">Simulyatsiya topilmadi</p>
          )}
        </div>
      </div>
    </div>
  );
}
