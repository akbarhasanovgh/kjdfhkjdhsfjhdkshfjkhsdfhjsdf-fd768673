import { useState, useMemo } from 'react';
import { useBoardStore } from '@/stores/boardStore';
import { ArrowLeft, ArrowSquareOut, Atom, MagnifyingGlass, Polygon } from "@phosphor-icons/react";

interface PhETSim {
  name: string;
  id: string;
  category: string;
}

const PHET_SIMS: PhETSim[] = [
  // === KIMYO (Chemistry) ===
  { name: 'Acid-Base Solutions', id: 'acid-base-solutions', category: 'Kimyo' },
  { name: 'Balancing Chemical Equations', id: 'balancing-chemical-equations', category: 'Kimyo' },
  { name: "Beer's Law Lab", id: 'beers-law-lab', category: 'Kimyo' },
  { name: 'Build a Molecule', id: 'build-a-molecule', category: 'Kimyo' },
  { name: 'Build a Nucleus', id: 'build-a-nucleus', category: 'Kimyo' },
  { name: 'Build an Atom', id: 'build-an-atom', category: 'Kimyo' },
  { name: 'Concentration', id: 'concentration', category: 'Kimyo' },
  { name: 'Density', id: 'density', category: 'Kimyo' },
  { name: 'Diffusion', id: 'diffusion', category: 'Kimyo' },
  { name: 'Gas Properties', id: 'gas-properties', category: 'Kimyo' },
  { name: 'Gases Intro', id: 'gases-intro', category: 'Kimyo' },
  { name: 'Isotopes and Atomic Mass', id: 'isotopes-and-atomic-mass', category: 'Kimyo' },
  { name: 'Molarity', id: 'molarity', category: 'Kimyo' },
  { name: 'Molecule Polarity', id: 'molecule-polarity', category: 'Kimyo' },
  { name: 'Molecule Shapes', id: 'molecule-shapes', category: 'Kimyo' },
  { name: 'Molecule Polygon: Basics', id: 'molecule-shapes-basics', category: 'Kimyo' },
  { name: 'Molecules and Light', id: 'molecules-and-light', category: 'Kimyo' },
  { name: 'pH Scale', id: 'ph-scale', category: 'Kimyo' },
  { name: 'pH Scale: Basics', id: 'ph-scale-basics', category: 'Kimyo' },
  { name: 'Reactants, Products and Leftovers', id: 'reactants-products-and-leftovers', category: 'Kimyo' },
  { name: 'States of Matter', id: 'states-of-matter', category: 'Kimyo' },
  { name: 'States of Matter: Basics', id: 'states-of-matter-basics', category: 'Kimyo' },

  // === FIZIKA: Mexanika (Mechanics) ===
  { name: 'Balancing Act', id: 'balancing-act', category: 'Mexanika' },
  { name: 'Buoyancy', id: 'buoyancy', category: 'Mexanika' },
  { name: 'Buoyancy: Basics', id: 'buoyancy-basics', category: 'Mexanika' },
  { name: 'Bumper', id: 'bumper', category: 'Mexanika' },
  { name: 'Collision Lab', id: 'collision-lab', category: 'Mexanika' },
  { name: 'Energy Forms and Changes', id: 'energy-forms-and-changes', category: 'Mexanika' },
  { name: 'Energy Skate Park', id: 'energy-skate-park', category: 'Mexanika' },
  { name: 'Energy Skate Park: Basics', id: 'energy-skate-park-basics', category: 'Mexanika' },
  { name: 'Forces and Motion: Basics', id: 'forces-and-motion-basics', category: 'Mexanika' },
  { name: 'Friction', id: 'friction', category: 'Mexanika' },
  { name: 'Gravity and Orbits', id: 'gravity-and-orbits', category: 'Mexanika' },
  { name: 'Gravity Force Lab', id: 'gravity-force-lab', category: 'Mexanika' },
  { name: 'Gravity Force Lab: Basics', id: 'gravity-force-lab-basics', category: 'Mexanika' },
  { name: "Hooke's Law", id: 'hookes-law', category: 'Mexanika' },
  { name: "Kepler's Laws", id: 'keplers-laws', category: 'Mexanika' },
  { name: 'Masses and Springs', id: 'masses-and-springs', category: 'Mexanika' },
  { name: 'Masses and Springs: Basics', id: 'masses-and-springs-basics', category: 'Mexanika' },
  { name: 'My Solar System', id: 'my-solar-system', category: 'Mexanika' },
  { name: 'Normal Modes', id: 'normal-modes', category: 'Mexanika' },
  { name: 'Pendulum Lab', id: 'pendulum-lab', category: 'Mexanika' },
  { name: 'Projectile Motion', id: 'projectile-motion', category: 'Mexanika' },
  { name: 'Projectile Data Lab', id: 'projectile-data-lab', category: 'Mexanika' },
  { name: 'Projectile Sampling Distributions', id: 'projectile-sampling-distributions', category: 'Mexanika' },
  { name: 'Under Pressure', id: 'under-pressure', category: 'Mexanika' },

  // === FIZIKA: Elektr va Magnetizm ===
  { name: 'Balloons and Static Electricity', id: 'balloons-and-static-electricity', category: 'Elektr' },
  { name: 'Capacitor Lab: Basics', id: 'capacitor-lab-basics', category: 'Elektr' },
  { name: 'Charges and Fields', id: 'charges-and-fields', category: 'Elektr' },
  { name: 'Circuit Construction Kit: AC', id: 'circuit-construction-kit-ac', category: 'Elektr' },
  { name: 'Circuit Construction Kit: AC (Virtual Lab)', id: 'circuit-construction-kit-ac-virtual-lab', category: 'Elektr' },
  { name: 'Circuit Construction Kit: DC', id: 'circuit-construction-kit-dc', category: 'Elektr' },
  { name: 'Circuit Construction Kit: DC (Virtual Lab)', id: 'circuit-construction-kit-dc-virtual-lab', category: 'Elektr' },
  { name: "Coulomb's Law", id: 'coulombs-law', category: 'Elektr' },
  { name: "Faraday's Electromagnetic Lab", id: 'faradays-electromagnetic-lab', category: 'Elektr' },
  { name: "Faraday's Law", id: 'faradays-law', category: 'Elektr' },
  { name: 'Generator', id: 'generator', category: 'Elektr' },
  { name: 'John Travoltage', id: 'john-travoltage', category: 'Elektr' },
  { name: 'Magnet and Compass', id: 'magnet-and-compass', category: 'Elektr' },
  { name: 'Magnets and Electromagnets', id: 'magnets-and-electromagnets', category: 'Elektr' },
  { name: "Ohm's Law", id: 'ohms-law', category: 'Elektr' },
  { name: 'Resistance in a Wire', id: 'resistance-in-a-wire', category: 'Elektr' },

  // === FIZIKA: To'lqinlar va Optika ===
  { name: 'Bending Light', id: 'bending-light', category: 'Optika' },
  { name: 'Blackbody Spectrum', id: 'blackbody-spectrum', category: 'Optika' },
  { name: 'Color Vision', id: 'color-vision', category: 'Optika' },
  { name: 'Fourier: Making Waves', id: 'fourier-making-waves', category: 'Optika' },
  { name: 'Geometric Optics', id: 'geometric-optics', category: 'Optika' },
  { name: 'Geometric Optics: Basics', id: 'geometric-optics-basics', category: 'Optika' },
  { name: 'Sound Waves', id: 'sound-waves', category: 'Optika' },
  { name: 'Wave Interference', id: 'wave-interference', category: 'Optika' },
  { name: 'Wave on a String', id: 'wave-on-a-string', category: 'Optika' },
  { name: 'Waves Intro', id: 'waves-intro', category: 'Optika' },

  // === Yadro fizikasi ===
  { name: 'Atomic Interactions', id: 'atomic-interactions', category: 'Yadro' },
  { name: 'Models of the Hydrogen Atom', id: 'models-of-the-hydrogen-atom', category: 'Yadro' },
  { name: 'Quantum Coin Toss', id: 'quantum-coin-toss', category: 'Yadro' },
  { name: 'Quantum Measurement', id: 'quantum-measurement', category: 'Yadro' },
  { name: 'Rutherford Scattering', id: 'rutherford-scattering', category: 'Yadro' },

  // === Biologiya ===
  { name: 'Gene Expression Essentials', id: 'gene-expression-essentials', category: 'Biologiya' },
  { name: 'Greenhouse Effect', id: 'greenhouse-effect', category: 'Biologiya' },
  { name: 'Membrane Transport', id: 'membrane-transport', category: 'Biologiya' },
  { name: 'Natural Selection', id: 'natural-selection', category: 'Biologiya' },
  { name: 'Neuron', id: 'neuron', category: 'Biologiya' },

  // === Matematika ===
  { name: 'Area Builder', id: 'area-builder', category: 'Matematika' },
  { name: 'Area Model Algebra', id: 'area-model-algebra', category: 'Matematika' },
  { name: 'Area Model Decimals', id: 'area-model-decimals', category: 'Matematika' },
  { name: 'Area Model Introduction', id: 'area-model-introduction', category: 'Matematika' },
  { name: 'Area Model Multiplication', id: 'area-model-multiplication', category: 'Matematika' },
  { name: 'Arithmetic', id: 'arithmetic', category: 'Matematika' },
  { name: 'Build a Fraction', id: 'build-a-fraction', category: 'Matematika' },
  { name: 'Calculus Grapher', id: 'calculus-grapher', category: 'Matematika' },
  { name: 'Center and Variability', id: 'center-and-variability', category: 'Matematika' },
  { name: 'Curve Fitting', id: 'curve-fitting', category: 'Matematika' },
  { name: 'Equality Explorer', id: 'equality-explorer', category: 'Matematika' },
  { name: 'Equality Explorer: Basics', id: 'equality-explorer-basics', category: 'Matematika' },
  { name: 'Equality Explorer: Two Variables', id: 'equality-explorer-two-variables', category: 'Matematika' },
  { name: 'Expression Exchange', id: 'expression-exchange', category: 'Matematika' },
  { name: 'Fraction Matcher', id: 'fraction-matcher', category: 'Matematika' },
  { name: 'Fractions: Equality', id: 'fractions-equality', category: 'Matematika' },
  { name: 'Fractions: Intro', id: 'fractions-intro', category: 'Matematika' },
  { name: 'Fractions: Mixed Numbers', id: 'fractions-mixed-numbers', category: 'Matematika' },
  { name: 'Function Builder', id: 'function-builder', category: 'Matematika' },
  { name: 'Function Builder: Basics', id: 'function-builder-basics', category: 'Matematika' },
  { name: 'Graphing Lines', id: 'graphing-lines', category: 'Matematika' },
  { name: 'Graphing Quadratics', id: 'graphing-quadratics', category: 'Matematika' },
  { name: 'Graphing Slope-Intercept', id: 'graphing-slope-intercept', category: 'Matematika' },
  { name: 'Least-Squares Regression', id: 'least-squares-regression', category: 'Matematika' },
  { name: 'Make a Ten', id: 'make-a-ten', category: 'Matematika' },
  { name: 'Mean: Share and Balance', id: 'mean-share-and-balance', category: 'Matematika' },
  { name: 'Number Compare', id: 'number-compare', category: 'Matematika' },
  { name: 'Number Line: Distance', id: 'number-line-distance', category: 'Matematika' },
  { name: 'Number Line: Integers', id: 'number-line-integers', category: 'Matematika' },
  { name: 'Number Line: Operations', id: 'number-line-operations', category: 'Matematika' },
  { name: 'Number Pairs', id: 'number-pairs', category: 'Matematika' },
  { name: 'Number Play', id: 'number-play', category: 'Matematika' },
  { name: 'Plinko Probability', id: 'plinko-probability', category: 'Matematika' },
  { name: 'Proportion Playground', id: 'proportion-playground', category: 'Matematika' },
  { name: 'Quadrilateral', id: 'quadrilateral', category: 'Matematika' },
  { name: 'Ratio and Proportion', id: 'ratio-and-proportion', category: 'Matematika' },
  { name: 'Trig Tour', id: 'trig-tour', category: 'Matematika' },
  { name: 'Unit Rates', id: 'unit-rates', category: 'Matematika' },
  { name: 'Vector Addition', id: 'vector-addition', category: 'Matematika' },
  { name: 'Vector Addition: Equations', id: 'vector-addition-equations', category: 'Matematika' },
];

const CATEGORIES = ['Hammasi', ...Array.from(new Set(PHET_SIMS.map(s => s.category)))];

function formatName(id: string): string {
  return id.split('-').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
}

export function PhETWidget({ widgetId }: { widgetId: string }) {
  const widget = useBoardStore(s => s.widgets.find(w => w.id === widgetId));
  const updateWidget = useBoardStore(s => s.updateWidget);
  const [search, setSearch] = useState('');
  const [activeCategory, setActiveCategory] = useState('Hammasi');

  const activeSim = widget?.config?.simId as string | undefined;

  const filtered = useMemo(() => {
    return PHET_SIMS.filter(s => {
      const matchesCategory = activeCategory === 'Hammasi' || s.category === activeCategory;
      const matchesSearch = !search || s.name.toLowerCase().includes(search.toLowerCase());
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
          <span className="text-xs font-bold truncate flex-1">{sim?.name || formatName(activeSim)}</span>
          <a
            href={`https://phet.colorado.edu/sims/html/${activeSim}/latest/${activeSim}_en.html`}
            target="_blank"
            rel="noopener noreferrer"
            className="p-1 hover:bg-secondary rounded transition-colors"
          >
            <ArrowSquareOut className="h-3.5 w-3.5" />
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
      <div className="p-2 border-b border-border shrink-0">
        <div className="relative">
          <MagnifyingGlass className="absolute left-2 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Simulyatsiya qidiring..."
            className="w-full h-8 pl-7 pr-2 text-xs border-2 border-foreground/20 bg-background text-foreground focus:outline-none focus:border-foreground placeholder:text-muted-foreground"
          />
        </div>
      </div>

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
            {cat} {cat !== 'Hammasi' ? `(${PHET_SIMS.filter(s => s.category === cat).length})` : `(${PHET_SIMS.length})`}
          </button>
        ))}
      </div>

      <div className="flex-1 overflow-y-auto min-h-0">
        <div className="grid grid-cols-1 gap-1 p-2">
          {filtered.map(sim => (
            <button
              key={sim.id}
              onClick={() => openSim(sim.id)}
              className="flex items-center gap-2.5 p-2 text-left border border-foreground/10 hover:border-foreground hover:bg-secondary/50 transition-all group"
            >
              <div className="shrink-0 w-7 h-7 flex items-center justify-center bg-primary/10 border border-primary/20">
                <Atom className="h-3.5 w-3.5 text-primary" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-xs font-bold truncate group-hover:text-primary transition-colors">{sim.name}</div>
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
