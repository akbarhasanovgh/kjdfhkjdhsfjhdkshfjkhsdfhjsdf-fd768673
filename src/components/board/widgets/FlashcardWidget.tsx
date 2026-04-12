import { useState, useCallback } from 'react';
import { useBoardStore } from '@/stores/boardStore';

import { motion, AnimatePresence } from 'framer-motion';
import { ArrowCounterClockwise, CaretLeft, CaretRight, Check, List, PencilSimple, Plus, Shuffle, Stack, Trash, X } from "@phosphor-icons/react";

interface Flashcard {
  id: string;
  front: string;
  back: string;
  known: boolean;
}

interface FlashcardDeck {
  id: string;
  name: string;
  cards: Flashcard[];
}

const uid = () => Math.random().toString(36).slice(2, 10);

const PRESET_COLORS = [
  'hsl(var(--primary))',
  'hsl(210 80% 55%)',
  'hsl(150 60% 45%)',
  'hsl(340 75% 55%)',
  'hsl(45 90% 50%)',
  'hsl(270 60% 55%)',
];

export function FlashcardWidget({ widgetId }: { widgetId: string }) {
  const updateWidget = useBoardStore(s => s.updateWidget);
  const widgets = useBoardStore(s => s.widgets);
  const widget = widgets.find(w => w.id === widgetId);
  
  const decks: FlashcardDeck[] = widget?.config?.decks || [];
  const activeDeckId: string | null = widget?.config?.activeDeckId || null;
  
  const activeDeck = decks.find(d => d.id === activeDeckId) || null;

  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [view, setView] = useState<'study' | 'edit' | 'decks'>('decks');
  const [editFront, setEditFront] = useState('');
  const [editBack, setEditBack] = useState('');
  const [editingCardId, setEditingCardId] = useState<string | null>(null);
  const [newDeckName, setNewDeckName] = useState('');
  const [studyMode, setStudyMode] = useState<'all' | 'unknown'>('all');

  const saveDecks = useCallback((newDecks: FlashcardDeck[], newActiveDeckId?: string | null) => {
    updateWidget(widgetId, {
      config: {
        ...widget?.config,
        decks: newDecks,
        activeDeckId: newActiveDeckId !== undefined ? newActiveDeckId : activeDeckId,
      }
    });
  }, [updateWidget, widgetId, widget?.config, activeDeckId]);

  const studyCards = activeDeck
    ? studyMode === 'unknown'
      ? activeDeck.cards.filter(c => !c.known)
      : activeDeck.cards
    : [];

  const currentCard = studyCards[currentIndex] || null;
  const progress = activeDeck ? activeDeck.cards.filter(c => c.known).length : 0;
  const total = activeDeck?.cards.length || 0;

  const addDeck = () => {
    const name = newDeckName.trim() || `Deck ${decks.length + 1}`;
    const newDeck: FlashcardDeck = { id: uid(), name, cards: [] };
    saveDecks([...decks, newDeck], newDeck.id);
    setNewDeckName('');
    setView('edit');
  };

  const deleteDeck = (id: string) => {
    const filtered = decks.filter(d => d.id !== id);
    saveDecks(filtered, filtered.length > 0 ? filtered[0].id : null);
    if (activeDeckId === id) {
      setView('decks');
      setCurrentIndex(0);
    }
  };

  const selectDeck = (id: string) => {
    saveDecks(decks, id);
    setCurrentIndex(0);
    setIsFlipped(false);
    setView('study');
  };

  const addCard = () => {
    if (!editFront.trim() || !activeDeck) return;
    const newCard: Flashcard = { id: uid(), front: editFront.trim(), back: editBack.trim(), known: false };
    const updated = decks.map(d => d.id === activeDeckId ? { ...d, cards: [...d.cards, newCard] } : d);
    saveDecks(updated);
    setEditFront('');
    setEditBack('');
  };

  const deleteCard = (cardId: string) => {
    const updated = decks.map(d =>
      d.id === activeDeckId ? { ...d, cards: d.cards.filter(c => c.id !== cardId) } : d
    );
    saveDecks(updated);
    if (currentIndex >= (activeDeck?.cards.length || 1) - 1) {
      setCurrentIndex(Math.max(0, currentIndex - 1));
    }
  };

  const updateCard = (cardId: string, front: string, back: string) => {
    const updated = decks.map(d =>
      d.id === activeDeckId
        ? { ...d, cards: d.cards.map(c => c.id === cardId ? { ...c, front, back } : c) }
        : d
    );
    saveDecks(updated);
    setEditingCardId(null);
  };

  const toggleKnown = (cardId: string) => {
    const updated = decks.map(d =>
      d.id === activeDeckId
        ? { ...d, cards: d.cards.map(c => c.id === cardId ? { ...c, known: !c.known } : c) }
        : d
    );
    saveDecks(updated);
  };

  const resetProgress = () => {
    const updated = decks.map(d =>
      d.id === activeDeckId
        ? { ...d, cards: d.cards.map(c => ({ ...c, known: false })) }
        : d
    );
    saveDecks(updated);
  };

  const shuffleCards = () => {
    if (!activeDeck) return;
    const shuffled = [...activeDeck.cards].sort(() => Math.random() - 0.5);
    const updated = decks.map(d =>
      d.id === activeDeckId ? { ...d, cards: shuffled } : d
    );
    saveDecks(updated);
    setCurrentIndex(0);
    setIsFlipped(false);
  };

  const navigate = (dir: -1 | 1) => {
    setIsFlipped(false);
    setCurrentIndex(prev => {
      const next = prev + dir;
      if (next < 0) return studyCards.length - 1;
      if (next >= studyCards.length) return 0;
      return next;
    });
  };

  // ── Decks List View ──
  if (view === 'decks') {
    return (
      <div className="flex flex-col h-full bg-background text-foreground">
        <div className="p-3 border-b border-border">
          <h3 className="font-bold text-sm flex items-center gap-2">
            <Stack className="h-4 w-4" /> Flashcard Decks
          </h3>
        </div>
        <div className="flex-1 overflow-y-auto p-3 space-y-2">
          {decks.length === 0 && (
            <div className="text-center text-muted-foreground text-sm py-8">
              Hali deck yo'q. Yangi deck yarating!
            </div>
          )}
          {decks.map((deck, i) => (
            <div
              key={deck.id}
              className="flex items-center gap-2 p-3 border-2 border-border hover:border-foreground/40 cursor-pointer transition-all group"
              onClick={() => selectDeck(deck.id)}
            >
              <div
                className="w-3 h-3 rounded-full shrink-0"
                style={{ background: PRESET_COLORS[i % PRESET_COLORS.length] }}
              />
              <div className="flex-1 min-w-0">
                <div className="font-bold text-sm truncate">{deck.name}</div>
                <div className="text-[11px] text-muted-foreground">
                  {deck.cards.length} ta karta · {deck.cards.filter(c => c.known).length} bilasiz
                </div>
              </div>
              <button
                onClick={e => { e.stopPropagation(); deleteDeck(deck.id); }}
                className="opacity-0 group-hover:opacity-100 p-1 hover:bg-destructive/20 transition-all"
              >
                <Trash className="h-3.5 w-3.5 text-destructive" />
              </button>
            </div>
          ))}
        </div>
        <div className="p-3 border-t border-border flex gap-2">
          <input
            value={newDeckName}
            onChange={e => setNewDeckName(e.target.value)}
            placeholder="Deck nomi..."
            className="flex-1 bg-secondary/50 border border-border px-2 py-1.5 text-sm focus:outline-none focus:border-primary"
            onKeyDown={e => e.key === 'Enter' && addDeck()}
          />
          <button
            onClick={addDeck}
            className="bg-primary text-primary-foreground px-3 py-1.5 text-sm font-bold hover:opacity-90 transition-opacity"
          >
            <Plus className="h-4 w-4" />
          </button>
        </div>
      </div>
    );
  }

  // ── Edit View ──
  if (view === 'edit') {
    return (
      <div className="flex flex-col h-full bg-background text-foreground">
        <div className="p-3 border-b border-border flex items-center justify-between">
          <div className="flex items-center gap-2">
            <button onClick={() => setView('decks')} className="text-muted-foreground hover:text-foreground">
              <CaretLeft className="h-4 w-4" />
            </button>
            <h3 className="font-bold text-sm truncate">{activeDeck?.name} — Tahrirlash</h3>
          </div>
          <button
            onClick={() => { setView('study'); setCurrentIndex(0); setIsFlipped(false); }}
            className="text-xs font-bold text-primary hover:underline"
          >
            O'rganish →
          </button>
        </div>

        {/* Add card form */}
        <div className="p-3 border-b border-border space-y-2">
          <input
            value={editFront}
            onChange={e => setEditFront(e.target.value)}
            placeholder="Old tomon (savol)..."
            className="w-full bg-secondary/50 border border-border px-2 py-1.5 text-sm focus:outline-none focus:border-primary"
          />
          <input
            value={editBack}
            onChange={e => setEditBack(e.target.value)}
            placeholder="Orqa tomon (javob)..."
            className="w-full bg-secondary/50 border border-border px-2 py-1.5 text-sm focus:outline-none focus:border-primary"
            onKeyDown={e => e.key === 'Enter' && addCard()}
          />
          <button
            onClick={addCard}
            disabled={!editFront.trim()}
            className="w-full bg-primary text-primary-foreground py-1.5 text-sm font-bold hover:opacity-90 disabled:opacity-40 transition-opacity"
          >
            <Plus className="h-4 w-4 inline mr-1" /> Karta qo'shish
          </button>
        </div>

        {/* Card list */}
        <div className="flex-1 overflow-y-auto p-3 space-y-1.5">
          {(activeDeck?.cards || []).map((card, i) => (
            <div key={card.id} className="border border-border p-2 text-xs group">
              {editingCardId === card.id ? (
                <EditCardInline
                  card={card}
                  onSave={(f, b) => updateCard(card.id, f, b)}
                  onCancel={() => setEditingCardId(null)}
                />
              ) : (
                <div className="flex items-start gap-2">
                  <span className="text-muted-foreground w-5 shrink-0">{i + 1}.</span>
                  <div className="flex-1 min-w-0">
                    <div className="font-semibold truncate">{card.front}</div>
                    <div className="text-muted-foreground truncate">{card.back || '—'}</div>
                  </div>
                  <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
                    <button onClick={() => setEditingCardId(card.id)} className="p-1 hover:bg-secondary">
                      <PencilSimple className="h-3 w-3" />
                    </button>
                    <button onClick={() => deleteCard(card.id)} className="p-1 hover:bg-destructive/20">
                      <Trash className="h-3 w-3 text-destructive" />
                    </button>
                  </div>
                </div>
              )}
            </div>
          ))}
          {(activeDeck?.cards.length || 0) === 0 && (
            <div className="text-center text-muted-foreground text-xs py-6">
              Kartalar yo'q. Yuqoridan qo'shing!
            </div>
          )}
        </div>
      </div>
    );
  }

  // ── Study View ──
  return (
    <div className="flex flex-col h-full bg-background text-foreground">
      {/* Header */}
      <div className="p-3 border-b border-border flex items-center justify-between">
        <div className="flex items-center gap-2">
          <button onClick={() => setView('decks')} className="text-muted-foreground hover:text-foreground">
            <Stack className="h-4 w-4" />
          </button>
          <h3 className="font-bold text-sm truncate">{activeDeck?.name}</h3>
        </div>
        <div className="flex items-center gap-1">
          <button onClick={() => setView('edit')} className="p-1.5 hover:bg-secondary transition-colors" title="Tahrirlash">
            <PencilSimple className="h-3.5 w-3.5" />
          </button>
          <button onClick={shuffleCards} className="p-1.5 hover:bg-secondary transition-colors" title="Aralashtirish">
            <Shuffle className="h-3.5 w-3.5" />
          </button>
          <button onClick={resetProgress} className="p-1.5 hover:bg-secondary transition-colors" title="Qayta boshlash">
            <ArrowCounterClockwise className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Progress bar */}
      <div className="px-3 pt-2">
        <div className="flex items-center justify-between text-[11px] text-muted-foreground mb-1">
          <span>{progress}/{total} bilasiz</span>
          <div className="flex gap-1">
            <button
              onClick={() => { setStudyMode('all'); setCurrentIndex(0); setIsFlipped(false); }}
              className={`px-1.5 py-0.5 text-[10px] font-bold transition-colors ${studyMode === 'all' ? 'bg-primary text-primary-foreground' : 'hover:bg-secondary'}`}
            >
              Hammasi
            </button>
            <button
              onClick={() => { setStudyMode('unknown'); setCurrentIndex(0); setIsFlipped(false); }}
              className={`px-1.5 py-0.5 text-[10px] font-bold transition-colors ${studyMode === 'unknown' ? 'bg-primary text-primary-foreground' : 'hover:bg-secondary'}`}
            >
              Bilmayman
            </button>
          </div>
        </div>
        <div className="w-full h-1.5 bg-secondary rounded-full overflow-hidden">
          <div
            className="h-full bg-primary transition-all duration-300"
            style={{ width: total > 0 ? `${(progress / total) * 100}%` : '0%' }}
          />
        </div>
      </div>

      {/* Card area */}
      <div className="flex-1 flex items-center justify-center p-4">
        {studyCards.length === 0 ? (
          <div className="text-center text-muted-foreground text-sm">
            {studyMode === 'unknown' ? (
              <div>
                <div className="text-2xl mb-2">🎉</div>
                <div className="font-bold">Hammasi o'rganildi!</div>
                <button onClick={() => setStudyMode('all')} className="text-primary text-xs mt-2 hover:underline">
                  Hammasini ko'rish
                </button>
              </div>
            ) : (
              <div>
                <div>Kartalar yo'q</div>
                <button onClick={() => setView('edit')} className="text-primary text-xs mt-1 hover:underline">
                  Karta qo'shish
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="w-full max-w-sm perspective-1000">
            <AnimatePresence mode="wait">
              <motion.div
                key={currentCard?.id + (isFlipped ? '-back' : '-front')}
                initial={{ rotateY: isFlipped ? -90 : 90, opacity: 0 }}
                animate={{ rotateY: 0, opacity: 1 }}
                exit={{ rotateY: isFlipped ? 90 : -90, opacity: 0 }}
                transition={{ duration: 0.25 }}
                onClick={() => setIsFlipped(!isFlipped)}
                className="w-full min-h-[140px] border-2 border-border hover:border-foreground/40 cursor-pointer flex flex-col items-center justify-center p-6 select-none transition-colors"
              >
                <div className="text-[10px] uppercase tracking-wider text-muted-foreground mb-2 font-bold">
                  {isFlipped ? 'Javob' : 'Savol'}
                </div>
                <div className="text-center font-bold text-base leading-relaxed whitespace-pre-wrap break-words">
                  {isFlipped ? currentCard?.back || '—' : currentCard?.front}
                </div>
                <div className="text-[10px] text-muted-foreground mt-3">
                  Bosing — {isFlipped ? 'savolni' : 'javobni'} ko'rish
                </div>
              </motion.div>
            </AnimatePresence>
          </div>
        )}
      </div>

      {/* Controls */}
      {studyCards.length > 0 && (
        <div className="p-3 border-t border-border">
          <div className="flex items-center justify-between mb-2">
            <button
              onClick={() => navigate(-1)}
              className="p-2 hover:bg-secondary transition-colors"
            >
              <CaretLeft className="h-4 w-4" />
            </button>
            <span className="text-xs text-muted-foreground font-bold">
              {currentIndex + 1} / {studyCards.length}
            </span>
            <button
              onClick={() => navigate(1)}
              className="p-2 hover:bg-secondary transition-colors"
            >
              <CaretRight className="h-4 w-4" />
            </button>
          </div>
          {currentCard && (
            <div className="flex gap-2">
              <button
                onClick={() => { toggleKnown(currentCard.id); navigate(1); }}
                className={`flex-1 py-1.5 text-xs font-bold transition-all ${
                  currentCard.known
                    ? 'bg-secondary text-foreground hover:bg-secondary/70'
                    : 'bg-primary text-primary-foreground hover:opacity-90'
                }`}
              >
                {currentCard.known ? '✕ Bilmayman' : '✓ Bilaman'}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function EditCardInline({ card, onSave, onCancel }: {
  card: Flashcard;
  onSave: (front: string, back: string) => void;
  onCancel: () => void;
}) {
  const [f, setF] = useState(card.front);
  const [b, setB] = useState(card.back);
  return (
    <div className="space-y-1">
      <input value={f} onChange={e => setF(e.target.value)} className="w-full bg-secondary/50 border border-border px-1.5 py-1 text-xs" />
      <input value={b} onChange={e => setB(e.target.value)} className="w-full bg-secondary/50 border border-border px-1.5 py-1 text-xs" />
      <div className="flex gap-1 justify-end">
        <button onClick={onCancel} className="p-1 hover:bg-secondary"><X className="h-3 w-3" /></button>
        <button onClick={() => onSave(f, b)} className="p-1 hover:bg-primary/20"><Check className="h-3 w-3 text-primary" /></button>
      </div>
    </div>
  );
}
