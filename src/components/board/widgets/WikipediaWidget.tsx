import { useState, useRef, useEffect, useCallback } from 'react';

import { MathRenderer } from '@/components/learning/MathRenderer';
import { BookOpen, CaretDown, CaretLeft, CaretRight, CaretUp, Globe, ImageSquare, List, MagnifyingGlass, SpinnerGap, X } from "@phosphor-icons/react";

type WikiPage = {
  title: string;
  extract: string;
  thumbnail?: string;
  originalimage?: string;
  description?: string;
  contentUrls?: { desktop: string };
};

type WikiImage = {
  url: string;
  title: string;
  description?: string;
};

type WikiSection = {
  title: string;
  content: string;
  level: number;
};

export function WikipediaWidget({ widgetId }: { widgetId: string }) {
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState<WikiPage | null>(null);
  const [sections, setSections] = useState<WikiSection[]>([]);
  const [images, setImages] = useState<WikiImage[]>([]);
  const [imagesLoading, setImagesLoading] = useState(false);
  const [expandedSections, setExpandedSections] = useState<Set<number>>(new Set([0]));
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [lightboxImg, setLightboxImg] = useState<WikiImage | null>(null);
  const [lightboxIdx, setLightboxIdx] = useState(0);
  const [allSectionsLoaded, setAllSectionsLoaded] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [allSectionsMeta, setAllSectionsMeta] = useState<any[]>([]);
  const [showToc, setShowToc] = useState(false);
  const [lang, setLang] = useState<'en' | 'uz'>('en');
  const scrollRef = useRef<HTMLDivElement>(null);
  const sectionRefs = useRef<Map<number, HTMLDivElement>>(new Map());

  const scrollToSection = useCallback((idx: number) => {
    // Expand the section
    setExpandedSections(prev => new Set([...prev, idx]));
    // Scroll to it after a tick
    setTimeout(() => {
      const el = sectionRefs.current.get(idx);
      if (el && scrollRef.current) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }, 100);
  }, []);

  const wikiBase = lang === 'uz' ? 'uz.wikipedia.org' : 'en.wikipedia.org';

  const FEATURED = lang === 'uz'
    ? ['Quyosh tizimi', 'DNK', "Sun'iy intellekt", 'Kvant mexanikasi']
    : ['Solar System', 'DNA', 'Artificial Intelligence', 'Quantum Mechanics'];

  const handleSearch = async (term: string) => {
    if (!term.trim()) return;
    setLoading(true);
    setPage(null);
    setSections([]);
    setImages([]);
    setSuggestions([]);
    setExpandedSections(new Set([0]));
    setAllSectionsLoaded(false);
    setAllSectionsMeta([]);

    try {
      // Fetch page summary
      const summaryRes = await fetch(
        `https://`+wikiBase+`/api/rest_v1/page/summary/${encodeURIComponent(term)}`,
        { headers: { Accept: 'application/json' } }
      );

      if (!summaryRes.ok) {
        // Try search instead
        const searchRes = await fetch(
          `https://`+wikiBase+`/w/api.php?action=opensearch&search=${encodeURIComponent(term)}&limit=5&format=json&origin=*`
        );
        if (searchRes.ok) {
          const [, titles] = await searchRes.json();
          if (titles?.length > 0) {
            setSuggestions(titles);
          }
        }
        setLoading(false);
        return;
      }

      const data = await summaryRes.json();
      const imgUrl = data.originalimage?.source || data.thumbnail?.source;
      setPage({
        title: data.title,
        extract: data.extract || '',
        thumbnail: data.thumbnail?.source?.replace(/\/\d+px-/, '/600px-'),
        originalimage: data.originalimage?.source,
        description: data.description,
        contentUrls: { desktop: data.content_urls?.desktop?.page || `https://`+wikiBase+`/wiki/${encodeURIComponent(data.title)}` },
      });

      // Fetch full article sections
      fetchSections(data.title);
      // Fetch images
      fetchImages(data.title);

    } catch {
      setPage(null);
    } finally {
      setLoading(false);
    }
  };

  const fetchSections = async (title: string) => {
    try {
      const res = await fetch(
        `https://`+wikiBase+`/w/api.php?action=parse&page=${encodeURIComponent(title)}&prop=sections|wikitext&format=json&origin=*`
      );
      if (!res.ok) return;
      const data = await res.json();
      const sectionList = (data.parse?.sections || []).filter(
        (s: any) => !['See also', 'References', 'External links', 'Notes', 'Further reading', 'Bibliography', 'Sources'].includes(s.line)
      );

      // Store all section meta for later "load more"
      setAllSectionsMeta(sectionList);

      // Fetch first 8 sections initially
      const initial = sectionList.slice(0, 8);
      const sectionContents = await fetchSectionContents(title, initial);
      setSections(sectionContents);

      if (sectionList.length <= 8) setAllSectionsLoaded(true);
    } catch { /* skip */ }
  };

  const fetchSectionContents = async (title: string, secs: any[]): Promise<WikiSection[]> => {
    const results: WikiSection[] = [];
    for (const sec of secs) {
      try {
        const contentRes = await fetch(
          `https://`+wikiBase+`/w/api.php?action=parse&page=${encodeURIComponent(title)}&section=${sec.index}&prop=text&format=json&origin=*`
        );
        if (contentRes.ok) {
          const contentData = await contentRes.json();
          const html = contentData.parse?.text?.['*'] || '';
          const text = html
            .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, '')
            .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, '')
            .replace(/<table[^>]*>[\s\S]*?<\/table>/gi, '')
            .replace(/<sup[^>]*>[\s\S]*?<\/sup>/gi, '')
            .replace(/<[^>]+>/g, ' ')
            .replace(/\[edit\]/g, '')
            .replace(/\[\d+\]/g, '')
            .replace(/&nbsp;/g, ' ')
            .replace(/&amp;/g, '&')
            .replace(/&lt;/g, '<')
            .replace(/&gt;/g, '>')
            .replace(/\s+/g, ' ')
            .trim();
          if (text.length > 20) {
            results.push({ title: sec.line, content: text, level: parseInt(sec.level) || 2 });
          }
        }
      } catch { /* skip */ }
    }
    return results;
  };

  const loadAllSections = async () => {
    if (!page || allSectionsLoaded) return;
    setLoadingMore(true);
    try {
      const remaining = allSectionsMeta.slice(8);
      const moreSections = await fetchSectionContents(page.title, remaining);
      setSections(prev => [...prev, ...moreSections]);
      setAllSectionsLoaded(true);
    } catch { /* skip */ }
    setLoadingMore(false);
  };

  const fetchImages = async (title: string) => {
    setImagesLoading(true);
    const imgs: WikiImage[] = [];
    try {
      const res = await fetch(
        `https://`+wikiBase+`/w/api.php?action=query&titles=${encodeURIComponent(title)}&prop=images&imlimit=10&format=json&origin=*`
      );
      if (res.ok) {
        const data = await res.json();
        const pages = data.query?.pages;
        if (pages) {
          const pg = Object.values(pages)[0] as any;
          const imgNames = (pg?.images || [])
            .map((img: any) => img.title)
            .filter((t: string) =>
              /\.(jpg|jpeg|png|svg)$/i.test(t) &&
              !t.includes('Icon') && !t.includes('Logo') && !t.includes('Flag') &&
              !t.includes('Commons-logo') && !t.includes('Wiki') && !t.includes('Ambox') &&
              !t.includes('Edit-clear') && !t.includes('Question_book') && !t.includes('Symbol')
            )
            .slice(0, 6);

          for (const imgName of imgNames) {
            try {
              const imgRes = await fetch(
                `https://`+wikiBase+`/w/api.php?action=query&titles=${encodeURIComponent(imgName)}&prop=imageinfo&iiprop=url|extmetadata&iiurlwidth=600&format=json&origin=*`
              );
              if (imgRes.ok) {
                const imgData = await imgRes.json();
                const imgPages = imgData.query?.pages;
                if (imgPages) {
                  const imgPage = Object.values(imgPages)[0] as any;
                  const info = imgPage?.imageinfo?.[0];
                  if (info?.thumburl || info?.url) {
                    const desc = info.extmetadata?.ImageDescription?.value?.replace(/<[^>]*>/g, '')?.slice(0, 150);
                    imgs.push({
                      url: info.thumburl || info.url,
                      title: imgName.replace('File:', '').replace(/\.[^.]+$/, '').replace(/_/g, ' '),
                      description: desc,
                    });
                  }
                }
              }
            } catch { /* skip */ }
          }
        }
      }
    } catch { /* skip */ }
    setImages(imgs);
    setImagesLoading(false);
  };

  const toggleSection = (idx: number) => {
    setExpandedSections(prev => {
      const next = new Set(prev);
      if (next.has(idx)) next.delete(idx);
      else next.add(idx);
      return next;
    });
  };

  return (
    <div className="flex flex-col h-full">
      {/* MagnifyingGlass bar */}
      <div className="flex gap-1.5 mb-2 shrink-0">
        {/* Language toggle */}
        <div className="flex h-8 rounded-lg border border-border overflow-hidden shrink-0">
          <button
            onClick={() => setLang('en')}
            className={`px-2 text-[10px] font-bold transition-colors ${lang === 'en' ? 'bg-primary text-primary-foreground' : 'bg-muted/30 text-muted-foreground hover:text-foreground'}`}
          >
            EN
          </button>
          <button
            onClick={() => setLang('uz')}
            className={`px-2 text-[10px] font-bold transition-colors ${lang === 'uz' ? 'bg-primary text-primary-foreground' : 'bg-muted/30 text-muted-foreground hover:text-foreground'}`}
          >
            UZ
          </button>
        </div>
        <div className="relative flex-1">
          <MagnifyingGlass className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
          <input
            value={query}
            onChange={e => setQuery(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && handleSearch(query)}
            placeholder={lang === 'uz' ? "Vikipediyada qidirish..." : "MagnifyingGlass Wikipedia..."}
            className="w-full h-8 pl-8 pr-3 text-xs bg-muted/30 border border-border rounded-lg text-foreground focus:outline-none focus:ring-1 focus:ring-primary/30 placeholder:text-muted-foreground/50"
          />
        </div>
        <button
          onClick={() => handleSearch(query)}
          disabled={loading}
          className="h-8 px-3 text-xs font-bold bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors disabled:opacity-50"
        >
          {loading ? <SpinnerGap className="h-3.5 w-3.5 animate-spin" /> : (lang === 'uz' ? 'Qidirish' : 'MagnifyingGlass')}
        </button>
      </div>

      {/* Content */}
      <div ref={scrollRef} className="flex-1 overflow-auto min-h-0 space-y-3">
        {/* Empty state */}
        {!page && !loading && suggestions.length === 0 && (
          <div className="flex flex-col items-center justify-center h-full gap-4 py-6">
            <div className="h-12 w-12 rounded-xl bg-primary/10 flex items-center justify-center">
              <Globe className="h-6 w-6 text-primary" />
            </div>
            <div className="text-center">
              <p className="text-sm font-bold text-foreground mb-1">Wikipedia</p>
              <p className="text-xs text-muted-foreground max-w-[220px]">
                MagnifyingGlass any topic to explore with images and full articles 📚🌍
              </p>
            </div>
            <div className="flex flex-wrap gap-1.5 justify-center max-w-[300px]">
              {FEATURED.map(s => (
                <button key={s} onClick={() => { setQuery(s); handleSearch(s); }}
                  className="px-2.5 py-1.5 text-[10px] rounded-full border border-border hover:border-primary/30 hover:bg-primary/5 text-muted-foreground hover:text-foreground transition-all">
                  {s}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* MagnifyingGlass suggestions */}
        {suggestions.length > 0 && !page && (
          <div className="space-y-1">
            <p className="text-[10px] text-muted-foreground font-medium uppercase tracking-wider">Did you mean:</p>
            {suggestions.map(s => (
              <button key={s} onClick={() => { setQuery(s); handleSearch(s); }}
                className="w-full text-left px-3 py-2 text-xs rounded-lg border border-border hover:border-primary/30 hover:bg-primary/5 text-foreground transition-all">
                {s}
              </button>
            ))}
          </div>
        )}

        {/* Loading */}
        {loading && (
          <div className="flex items-center justify-center py-12">
            <SpinnerGap className="h-6 w-6 animate-spin text-primary" />
          </div>
        )}

        {/* Article */}
        {page && (
          <div className="space-y-3">
            {/* Hero image */}
            {page.thumbnail && (
              <div className="relative rounded-lg overflow-hidden border border-border cursor-pointer"
                onClick={() => setLightboxImg({ url: page.originalimage || page.thumbnail!, title: page.title })}>
                <img src={page.thumbnail} alt={page.title} className="w-full max-h-[200px] object-cover hover:scale-105 transition-transform duration-300" loading="lazy" />
                <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/70 to-transparent px-3 py-2">
                  <h2 className="text-sm font-bold text-white">{page.title}</h2>
                  {page.description && <p className="text-[10px] text-white/70">{page.description}</p>}
                </div>
              </div>
            )}

            {/* Title (if no image) */}
            {!page.thumbnail && (
              <div>
                <h2 className="text-base font-bold text-foreground">{page.title}</h2>
                {page.description && <p className="text-[10px] text-muted-foreground">{page.description}</p>}
              </div>
            )}

            {/* Summary */}
            <div className="text-xs text-muted-foreground leading-relaxed">
              <MathRenderer text={page.extract} />
            </div>

            {/* Table of Contents */}
            {sections.length > 1 && (
              <div className="border border-border/50 rounded-lg overflow-hidden">
                <button
                  onClick={() => setShowToc(p => !p)}
                  className="w-full flex items-center justify-between px-3 py-2 hover:bg-muted/30 transition-colors"
                >
                  <div className="flex items-center gap-1.5">
                    <List className="h-3.5 w-3.5 text-primary" />
                    <span className="text-[10px] font-bold text-foreground uppercase tracking-wider">Contents</span>
                    <span className="text-[9px] text-muted-foreground">({sections.length})</span>
                  </div>
                  {showToc ? <CaretUp className="h-3 w-3 text-muted-foreground" /> : <CaretDown className="h-3 w-3 text-muted-foreground" />}
                </button>
                {showToc && (
                  <div className="px-2 pb-2 max-h-[200px] overflow-auto">
                    <nav className="space-y-0.5">
                      {sections.map((sec, i) => (
                        <button
                          key={i}
                          onClick={() => { scrollToSection(i); setShowToc(false); }}
                          className={`w-full text-left px-2 py-1.5 rounded text-[11px] hover:bg-primary/10 hover:text-foreground transition-colors ${
                            sec.level > 2 ? 'pl-5 text-muted-foreground/70' : 'text-muted-foreground font-medium'
                          }`}
                        >
                          {sec.title}
                        </button>
                      ))}
                    </nav>
                  </div>
                )}
              </div>
            )}

            {/* Image gallery */}
            {(images.length > 0 || imagesLoading) && (
              <div>
                <div className="flex items-center gap-1.5 mb-1.5">
                  <ImageSquare className="h-3 w-3 text-primary" />
                  <span className="text-[10px] font-bold text-foreground uppercase tracking-wider">Images</span>
                  {imagesLoading && <SpinnerGap className="h-3 w-3 animate-spin text-muted-foreground" />}
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  {images.map((img, i) => (
                    <div key={i} onClick={() => { setLightboxImg(img); setLightboxIdx(i); }}
                      className="relative rounded-lg overflow-hidden border border-border/50 group cursor-pointer hover:ring-2 hover:ring-primary/30 transition-all">
                      <img src={img.url} alt={img.title} className="w-full h-[80px] object-cover" loading="lazy" />
                      <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/70 to-transparent px-1.5 py-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        <span className="text-[8px] text-white/90 line-clamp-1">{img.title}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Sections */}
            {sections.length > 0 && (
              <div className="space-y-1">
                {sections.map((sec, i) => (
                  <div key={i} ref={el => { if (el) sectionRefs.current.set(i, el); }} className="border border-border/50 rounded-lg overflow-hidden">
                    <button
                      onClick={() => toggleSection(i)}
                      className="w-full flex items-center justify-between px-3 py-2 text-left hover:bg-muted/30 transition-colors"
                    >
                      <span className={`text-xs font-bold text-foreground ${sec.level > 2 ? 'pl-3' : ''}`}>{sec.title}</span>
                      {expandedSections.has(i) ? <CaretUp className="h-3 w-3 text-muted-foreground" /> : <CaretDown className="h-3 w-3 text-muted-foreground" />}
                    </button>
                    {expandedSections.has(i) && (
                      <div className="px-3 pb-2 text-[11px] text-muted-foreground leading-relaxed">
                        <MathRenderer text={sec.content} />
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}

            {/* Load full article button */}
            {!allSectionsLoaded && allSectionsMeta.length > 8 && (
              <button
                onClick={loadAllSections}
                disabled={loadingMore}
                className="w-full flex items-center justify-center gap-2 px-3 py-2.5 rounded-lg border border-primary/20 bg-primary/5 hover:bg-primary/10 transition-all text-xs font-bold text-foreground"
              >
                {loadingMore ? (
                  <><SpinnerGap className="h-3.5 w-3.5 animate-spin" /> Loading full article...</>
                ) : (
                  <><BookOpen className="h-3.5 w-3.5 text-primary" /> Read full article ({allSectionsMeta.length - 8} more sections)</>
                )}
              </button>
            )}

            {/* Related searches */}
            <div className="pt-2 border-t border-border/30">
              <span className="text-[9px] text-muted-foreground/70 font-medium uppercase tracking-wider mb-1.5 block">Related topics</span>
              <RelatedTopics title={page.title} onSelect={(t) => { setQuery(t); handleSearch(t); }} wikiBase={wikiBase} />
            </div>
          </div>
        )}

        {/* Image Lightbox */}
        {lightboxImg && (
          <div className="fixed inset-0 z-[9999] bg-black/80 flex items-center justify-center"
            onClick={() => setLightboxImg(null)}>
            <div className="relative max-w-[90vw] max-h-[90vh] flex flex-col items-center" onClick={e => e.stopPropagation()}>
              <button onClick={() => setLightboxImg(null)}
                className="absolute -top-3 -right-3 z-10 h-7 w-7 rounded-full bg-background/90 border border-border flex items-center justify-center hover:bg-background transition-colors">
                <X className="h-4 w-4 text-foreground" />
              </button>
              {images.length > 1 && (
                <>
                  <button onClick={() => { const prev = (lightboxIdx - 1 + images.length) % images.length; setLightboxIdx(prev); setLightboxImg(images[prev]); }}
                    className="absolute left-2 top-1/2 -translate-y-1/2 h-8 w-8 rounded-full bg-background/80 border border-border flex items-center justify-center hover:bg-background">
                    <CaretLeft className="h-4 w-4 text-foreground" />
                  </button>
                  <button onClick={() => { const next = (lightboxIdx + 1) % images.length; setLightboxIdx(next); setLightboxImg(images[next]); }}
                    className="absolute right-2 top-1/2 -translate-y-1/2 h-8 w-8 rounded-full bg-background/80 border border-border flex items-center justify-center hover:bg-background">
                    <CaretRight className="h-4 w-4 text-foreground" />
                  </button>
                </>
              )}
              <img src={lightboxImg.url.replace(/\/\d+px-/, '/1200px-')} alt={lightboxImg.title}
                className="max-w-full max-h-[80vh] rounded-lg object-contain" />
              <div className="mt-2 text-center">
                <p className="text-sm font-medium text-white">{lightboxImg.title}</p>
                {lightboxImg.description && <p className="text-xs text-white/60 mt-0.5">{lightboxImg.description}</p>}
                <p className="text-[10px] text-white/40 mt-1">{lightboxIdx + 1} / {images.length}</p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function RelatedTopics({ title, onSelect, wikiBase }: { title: string; onSelect: (t: string) => void; wikiBase: string }) {
  const [topics, setTopics] = useState<string[]>([]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(
          `https://${wikiBase}/w/api.php?action=query&titles=${encodeURIComponent(title)}&prop=links&pllimit=10&plnamespace=0&format=json&origin=*`
        );
        if (res.ok) {
          const data = await res.json();
          const pages = data.query?.pages;
          if (pages) {
            const pg = Object.values(pages)[0] as any;
            const links = (pg?.links || [])
              .map((l: any) => l.title)
              .filter((t: string) => t.length > 2 && t.length < 40 && !t.includes(':'))
              .slice(0, 5);
            if (!cancelled) setTopics(links);
          }
        }
      } catch { /* skip */ }
    })();
    return () => { cancelled = true; };
  }, [title, wikiBase]);

  if (topics.length === 0) return null;

  return (
    <div className="flex flex-wrap gap-1.5">
      {topics.map(t => (
        <button key={t} onClick={() => onSelect(t)}
          className="px-2.5 py-1.5 text-[10px] rounded-full border border-primary/20 bg-primary/5 hover:bg-primary/10 hover:border-primary/40 text-foreground transition-all">
          {t}
        </button>
      ))}
    </div>
  );
}
