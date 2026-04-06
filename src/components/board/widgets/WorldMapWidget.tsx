import { useState, useCallback, useMemo, useRef, useEffect } from 'react';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Input } from '@/components/ui/input';
import { Globe2, Map, Search, X, Users, DollarSign, MapPin, Phone, Languages, Clock, ArrowLeft, ExternalLink } from 'lucide-react';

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
          <div className="relative rounded-lg overflow-hidden h-28 bg-accent/20">
            <img src={country.flags.svg} alt="" className="w-full h-full object-cover opacity-20" />
            <div className="absolute inset-0 flex items-center justify-center flex-col">
              <img src={country.flags.svg} alt={country.name.common} className="h-14 shadow-xl rounded" />
              <p className="text-[10px] text-muted-foreground mt-1">{country.name.official}</p>
            </div>
          </div>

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

// ─── Region filters ───
const REGIONS = ['Barchasi', 'Africa', 'Americas', 'Asia', 'Europe', 'Oceania'];

// ─── Main Widget ───
export function WorldMapWidget({ widgetId }: { widgetId: string }) {
  const [countries, setCountries] = useState<CountryData[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [region, setRegion] = useState('Barchasi');
  const [selectedCountry, setSelectedCountry] = useState<CountryData | null>(null);
  const fetchedRef = useRef(false);

  useEffect(() => {
    if (fetchedRef.current) return;
    fetchedRef.current = true;
    setLoading(true);
    // REST Countries v3.1 allows max 10 fields
    fetch('https://restcountries.com/v3.1/all?fields=name,capital,population,area,region,subregion,flags,latlng,cca3,borders')
      .then(r => {
        if (!r.ok) throw new Error('API error');
        return r.json();
      })
      .then((data: CountryData[]) => {
        setCountries(data.sort((a, b) => a.name.common.localeCompare(b.name.common)));
      })
      .catch(() => setError('Ma\'lumotlarni yuklashda xatolik'))
      .finally(() => setLoading(false));
  }, []);

  // Fetch full details for selected country
  const selectCountry = useCallback((c: CountryData) => {
    // Fetch full data for this country
    fetch(`https://restcountries.com/v3.1/alpha/${c.cca3}`)
      .then(r => r.json())
      .then((data: CountryData[]) => {
        if (data && data[0]) setSelectedCountry(data[0]);
        else setSelectedCountry(c);
      })
      .catch(() => setSelectedCountry(c));
  }, []);

  const filtered = useMemo(() => {
    let list = countries;
    if (region !== 'Barchasi') {
      list = list.filter(c => c.region === region);
    }
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(c =>
        c.name.common.toLowerCase().includes(q) ||
        c.capital?.some(cap => cap.toLowerCase().includes(q))
      );
    }
    return list;
  }, [countries, search, region]);

  if (selectedCountry) {
    return <CountryDetail country={selectedCountry} onBack={() => setSelectedCountry(null)} />;
  }

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex flex-col gap-1.5 p-2 border-b border-foreground/10 shrink-0">
        <div className="relative">
          <Search className="h-3 w-3 absolute left-2 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Davlat yoki poytaxt qidiring..."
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
        <div className="flex gap-1 flex-wrap">
          {REGIONS.map(r => (
            <button
              key={r}
              onClick={() => setRegion(r)}
              className={`px-2 py-0.5 rounded text-[10px] font-bold transition-all ${
                region === r
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-accent/30 text-muted-foreground hover:bg-accent/50'
              }`}
            >
              {r}
            </button>
          ))}
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 min-h-0">
        {loading ? (
          <div className="flex items-center justify-center h-full">
            <div className="animate-spin h-6 w-6 border-2 border-primary border-t-transparent rounded-full" />
          </div>
        ) : error ? (
          <div className="flex items-center justify-center h-full">
            <p className="text-xs text-destructive">{error}</p>
          </div>
        ) : (
          <ScrollArea className="h-full">
            <div className="p-2 space-y-0.5">
              <p className="text-[10px] text-muted-foreground px-1 pb-1">{filtered.length} davlat topildi</p>
              {filtered.length === 0 && (
                <p className="text-xs text-muted-foreground text-center py-8">Hech narsa topilmadi</p>
              )}
              {filtered.map(c => (
                <button
                  key={c.cca3}
                  onClick={() => selectCountry(c)}
                  className="w-full flex items-center gap-2.5 p-2 rounded-lg hover:bg-accent/40 transition-all text-left group"
                >
                  <img src={c.flags.svg} alt={c.name.common} className="h-5 w-8 object-cover rounded shadow-sm shrink-0 border border-foreground/5" />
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
