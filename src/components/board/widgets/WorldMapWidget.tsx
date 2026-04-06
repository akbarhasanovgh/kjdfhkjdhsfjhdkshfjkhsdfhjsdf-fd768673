import { useState, useCallback, useMemo, Suspense, useRef, useEffect } from 'react';
import { useBoardStore } from '@/stores/boardStore';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Globe2, Map, Search, X, Users, DollarSign, MapPin, Phone, Languages, Clock, ArrowLeft, ExternalLink } from 'lucide-react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, Sphere, Html } from '@react-three/drei';
import * as THREE from 'three';

// ─── REST Countries API ───
interface CountryData {
  name: { common: string; official: string };
  capital?: string[];
  population: number;
  area: number;
  region: string;
  subregion?: string;
  languages?: Record<string, string>;
  currencies?: Record<string, { name: string; symbol: string }>;
  timezones?: string[];
  flags: { png: string; svg: string };
  latlng?: [number, number];
  borders?: string[];
  cca3: string;
  maps?: { googleMaps: string };
  continents?: string[];
  idd?: { root?: string; suffixes?: string[] };
}

const formatNumber = (n: number) => n.toLocaleString('uz-UZ');

// ─── 3D Globe ───
function GlobeMarker({ lat, lng, name, onClick }: { lat: number; lng: number; name: string; onClick: () => void }) {
  const phi = (90 - lat) * (Math.PI / 180);
  const theta = (lng + 180) * (Math.PI / 180);
  const r = 1.02;
  const x = -(r * Math.sin(phi) * Math.cos(theta));
  const z = r * Math.sin(phi) * Math.sin(theta);
  const y = r * Math.cos(phi);

  return (
    <mesh position={[x, y, z]} onClick={(e) => { e.stopPropagation(); onClick(); }}>
      <sphereGeometry args={[0.02, 8, 8]} />
      <meshBasicMaterial color="#ef4444" />
    </mesh>
  );
}

function RotatingGlobe({ children }: { children: React.ReactNode }) {
  const ref = useRef<THREE.Group>(null);
  useFrame((_, delta) => {
    if (ref.current) ref.current.rotation.y += delta * 0.1;
  });
  return <group ref={ref}>{children}</group>;
}

function Globe3D({ countries, onSelectCountry }: { countries: CountryData[]; onSelectCountry: (c: CountryData) => void }) {
  const textureUrl = 'https://unpkg.com/three-globe@2.31.0/example/img/earth-blue-marble.jpg';
  const [texture, setTexture] = useState<THREE.Texture | null>(null);

  useEffect(() => {
    const loader = new THREE.TextureLoader();
    loader.load(textureUrl, (t) => setTexture(t), undefined, () => {});
  }, []);

  return (
    <Canvas camera={{ position: [0, 0, 2.8], fov: 45 }} style={{ width: '100%', height: '100%' }}>
      <ambientLight intensity={1.2} />
      <directionalLight position={[5, 3, 5]} intensity={0.8} />
      <RotatingGlobe>
        <Sphere args={[1, 64, 64]}>
          {texture ? (
            <meshStandardMaterial map={texture} />
          ) : (
            <meshStandardMaterial color="#1e40af" />
          )}
        </Sphere>
        {countries.filter(c => c.latlng).slice(0, 50).map(c => (
          <GlobeMarker
            key={c.cca3}
            lat={c.latlng![0]}
            lng={c.latlng![1]}
            name={c.name.common}
            onClick={() => onSelectCountry(c)}
          />
        ))}
      </RotatingGlobe>
      <OrbitControls enableZoom enablePan={false} minDistance={1.8} maxDistance={5} />
    </Canvas>
  );
}

// ─── 2D Map (iframe-based, lightweight) ───
function Map2D({ onSelectCountry, searchQuery }: { onSelectCountry: (name: string) => void; searchQuery: string }) {
  return (
    <div className="w-full h-full flex items-center justify-center relative">
      <iframe
        src="https://www.google.com/maps/embed?pb=!1m14!1m12!1m3!1d60000000!2d0!3d20!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4v1"
        className="w-full h-full border-0 rounded-lg"
        allowFullScreen
        loading="lazy"
        referrerPolicy="no-referrer-when-downgrade"
      />
    </div>
  );
}

// ─── Country Detail Card ───
function CountryDetail({ country, onBack }: { country: CountryData; onBack: () => void }) {
  const languages = country.languages ? Object.values(country.languages).join(', ') : '—';
  const currencies = country.currencies
    ? Object.values(country.currencies).map(c => `${c.name} (${c.symbol})`).join(', ')
    : '—';
  const phoneCode = country.idd?.root
    ? `${country.idd.root}${country.idd.suffixes?.[0] || ''}`
    : '—';

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center gap-2 p-3 border-b border-foreground/10 shrink-0">
        <button onClick={onBack} className="p-1 hover:bg-accent rounded transition-colors">
          <ArrowLeft className="h-4 w-4" />
        </button>
        <img src={country.flags.svg} alt={country.name.common} className="h-5 w-8 object-cover rounded shadow-sm" />
        <h3 className="font-black text-sm uppercase truncate">{country.name.common}</h3>
      </div>
      <ScrollArea className="flex-1 p-3">
        <div className="space-y-3">
          {/* Hero */}
          <div className="relative rounded-lg overflow-hidden h-28 bg-accent/20">
            <img src={country.flags.svg} alt="" className="w-full h-full object-cover opacity-20" />
            <div className="absolute inset-0 flex items-center justify-center flex-col">
              <img src={country.flags.svg} alt={country.name.common} className="h-14 shadow-xl rounded" />
              <p className="text-[10px] text-muted-foreground mt-1">{country.name.official}</p>
            </div>
          </div>

          {/* Stats grid */}
          <div className="grid grid-cols-2 gap-2">
            <StatCard icon={<MapPin className="h-3.5 w-3.5" />} label="Poytaxt" value={country.capital?.[0] || '—'} />
            <StatCard icon={<Users className="h-3.5 w-3.5" />} label="Aholi" value={formatNumber(country.population)} />
            <StatCard icon={<Map className="h-3.5 w-3.5" />} label="Maydon" value={`${formatNumber(country.area)} km²`} />
            <StatCard icon={<Globe2 className="h-3.5 w-3.5" />} label="Mintaqa" value={country.subregion || country.region} />
            <StatCard icon={<Languages className="h-3.5 w-3.5" />} label="Tillar" value={languages} />
            <StatCard icon={<DollarSign className="h-3.5 w-3.5" />} label="Valyuta" value={currencies} />
            <StatCard icon={<Phone className="h-3.5 w-3.5" />} label="Telefon kodi" value={phoneCode} />
            <StatCard icon={<Clock className="h-3.5 w-3.5" />} label="Vaqt zonasi" value={country.timezones?.[0] || '—'} />
          </div>

          {/* Borders */}
          {country.borders && country.borders.length > 0 && (
            <div className="bg-accent/30 rounded-lg p-2.5">
              <p className="text-[10px] font-bold text-muted-foreground uppercase mb-1">Chegaradosh davlatlar</p>
              <div className="flex flex-wrap gap-1">
                {country.borders.map(b => (
                  <span key={b} className="text-[10px] bg-background/60 px-1.5 py-0.5 rounded font-medium">{b}</span>
                ))}
              </div>
            </div>
          )}

          {/* Google Maps link */}
          {country.maps?.googleMaps && (
            <a
              href={country.maps.googleMaps}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1.5 text-xs text-primary hover:underline font-bold"
            >
              <ExternalLink className="h-3 w-3" />
              Google Maps da ochish
            </a>
          )}
        </div>
      </ScrollArea>
    </div>
  );
}

function StatCard({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="bg-accent/20 rounded-lg p-2 space-y-0.5">
      <div className="flex items-center gap-1 text-muted-foreground">
        {icon}
        <span className="text-[10px] font-bold uppercase">{label}</span>
      </div>
      <p className="text-xs font-bold text-foreground truncate" title={value}>{value}</p>
    </div>
  );
}

// ─── Main Widget ───
type ViewMode = 'globe' | 'map' | 'list';

export function WorldMapWidget({ widgetId }: { widgetId: string }) {
  const [viewMode, setViewMode] = useState<ViewMode>('list');
  const [countries, setCountries] = useState<CountryData[]>([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [selectedCountry, setSelectedCountry] = useState<CountryData | null>(null);
  const fetchedRef = useRef(false);

  // Fetch all countries on mount
  useEffect(() => {
    if (fetchedRef.current) return;
    fetchedRef.current = true;
    setLoading(true);
    fetch('https://restcountries.com/v3.1/all?fields=name,capital,population,area,region,subregion,languages,currencies,timezones,flags,latlng,borders,cca3,maps,continents,idd')
      .then(r => r.json())
      .then((data: CountryData[]) => {
        setCountries(data.sort((a, b) => a.name.common.localeCompare(b.name.common)));
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const filtered = useMemo(() => {
    if (!search.trim()) return countries;
    const q = search.toLowerCase();
    return countries.filter(c =>
      c.name.common.toLowerCase().includes(q) ||
      c.name.official.toLowerCase().includes(q) ||
      c.capital?.some(cap => cap.toLowerCase().includes(q)) ||
      c.region.toLowerCase().includes(q)
    );
  }, [countries, search]);

  const handleSelectCountry = useCallback((c: CountryData) => {
    setSelectedCountry(c);
  }, []);

  const handleSelectByName = useCallback((name: string) => {
    const c = countries.find(c => c.name.common.toLowerCase() === name.toLowerCase());
    if (c) setSelectedCountry(c);
  }, [countries]);

  if (selectedCountry) {
    return <CountryDetail country={selectedCountry} onBack={() => setSelectedCountry(null)} />;
  }

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center gap-1.5 p-2 border-b border-foreground/10 shrink-0">
        <div className="flex bg-accent/30 rounded-md p-0.5 gap-0.5">
          {([
            { mode: 'list' as ViewMode, icon: <Map className="h-3 w-3" />, label: 'Ro\'yxat' },
            { mode: 'globe' as ViewMode, icon: <Globe2 className="h-3 w-3" />, label: '3D Globus' },
          ]).map(v => (
            <button
              key={v.mode}
              onClick={() => setViewMode(v.mode)}
              className={`flex items-center gap-1 px-2 py-1 rounded text-[10px] font-bold transition-all ${
                viewMode === v.mode ? 'bg-background shadow-sm text-foreground' : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              {v.icon} {v.label}
            </button>
          ))}
        </div>
        <div className="flex-1 relative ml-1">
          <Search className="h-3 w-3 absolute left-2 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Davlat qidiring..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="h-7 pl-7 text-xs bg-accent/20 border-foreground/10"
          />
          {search && (
            <button onClick={() => setSearch('')} className="absolute right-1.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
              <X className="h-3 w-3" />
            </button>
          )}
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 min-h-0">
        {loading ? (
          <div className="flex items-center justify-center h-full">
            <div className="animate-spin h-6 w-6 border-2 border-primary border-t-transparent rounded-full" />
          </div>
        ) : viewMode === 'globe' ? (
          <Suspense fallback={
            <div className="flex items-center justify-center h-full">
              <div className="animate-spin h-6 w-6 border-2 border-primary border-t-transparent rounded-full" />
            </div>
          }>
            <Globe3D countries={filtered} onSelectCountry={handleSelectCountry} />
          </Suspense>
        ) : (
          <ScrollArea className="h-full">
            <div className="p-2 space-y-1">
              {filtered.length === 0 && (
                <p className="text-xs text-muted-foreground text-center py-8">Hech narsa topilmadi</p>
              )}
              {filtered.map(c => (
                <button
                  key={c.cca3}
                  onClick={() => handleSelectCountry(c)}
                  className="w-full flex items-center gap-2.5 p-2 rounded-lg hover:bg-accent/40 transition-all text-left group"
                >
                  <img src={c.flags.svg} alt={c.name.common} className="h-5 w-8 object-cover rounded shadow-sm shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-bold text-foreground truncate">{c.name.common}</p>
                    <p className="text-[10px] text-muted-foreground truncate">
                      {c.capital?.[0] || '—'} · {c.region} · {formatNumber(c.population)} aholi
                    </p>
                  </div>
                </button>
              ))}
            </div>
          </ScrollArea>
        )}
      </div>
    </div>
  );
}
