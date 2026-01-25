import { useState } from "react";
import { SidebarLayout } from "@/components/SidebarLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { motion, AnimatePresence } from "framer-motion";
import { Search, Volume2, BookOpen, Loader2, ExternalLink, Languages } from "lucide-react";
import { toast } from "sonner";
import { useSubscription, useIncrementUsage } from "@/hooks/useSubscription";
import { UsageBadge } from "@/components/subscription/SubscriptionGuard";
import { useAuth } from "@/lib/auth";

interface Phonetic {
  text?: string;
  audio?: string;
}

interface Definition {
  definition: string;
  example?: string;
  synonyms?: string[];
  antonyms?: string[];
}

interface Meaning {
  partOfSpeech: string;
  definitions: Definition[];
  synonyms?: string[];
  antonyms?: string[];
}

interface DictionaryEntry {
  word: string;
  phonetic?: string;
  phonetics: Phonetic[];
  origin?: string;
  meanings: Meaning[];
  sourceUrls?: string[];
}

export default function DictionaryPage() {
  const [searchWord, setSearchWord] = useState("");
  const [results, setResults] = useState<DictionaryEntry[] | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [recentSearches, setRecentSearches] = useState<string[]>([]);
  
  const { user } = useAuth();
  const { canPerformAction, tier } = useSubscription();
  const incrementUsage = useIncrementUsage();

  const searchDictionary = async (word: string) => {
    if (!word.trim()) return;
    
    // Check usage limit for free users
    if (user && tier === "free" && !canPerformAction("dictionary_lookups")) {
      toast.error("You've reached your monthly dictionary lookup limit. Upgrade for unlimited access.");
      return;
    }
    
    setIsLoading(true);
    setError(null);
    setResults(null);

    try {
      // Increment usage for logged-in users
      if (user) {
        incrementUsage.mutate("dictionary_lookups");
      }
      const response = await fetch(`https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(word.trim())}`);
      
      if (!response.ok) {
        if (response.status === 404) {
          setError(`No definitions found for "${word}"`);
        } else {
          setError("Failed to fetch definition. Please try again.");
        }
        return;
      }

      const data: DictionaryEntry[] = await response.json();
      setResults(data);
      
      // Add to recent searches
      setRecentSearches(prev => {
        const filtered = prev.filter(w => w.toLowerCase() !== word.toLowerCase());
        return [word, ...filtered].slice(0, 10);
      });
    } catch (err) {
      setError("Network error. Please check your connection.");
    } finally {
      setIsLoading(false);
    }
  };

  const playAudio = (audioUrl: string) => {
    if (!audioUrl) {
      toast.error("No audio available for this word");
      return;
    }
    const audio = new Audio(audioUrl);
    audio.play().catch(() => toast.error("Could not play audio"));
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    searchDictionary(searchWord);
  };

  const getAudioUrl = (phonetics: Phonetic[]) => {
    return phonetics.find(p => p.audio)?.audio || "";
  };

  return (
    <SidebarLayout>
      <div className="p-6 max-w-4xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <h1 className="text-3xl font-bold mb-2 flex items-center gap-3">
            <Languages className="h-8 w-8 text-primary" />
            Dictionary & Vocabulary
            {user && tier === "free" && (
              <UsageBadge usageType="dictionary_lookups" />
            )}
          </h1>
          <p className="text-muted-foreground">
            Look up word definitions, pronunciation, and examples
          </p>
        </motion.div>

        {/* Search Form */}
        <form onSubmit={handleSearch} className="mb-6">
          <div className="flex gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                value={searchWord}
                onChange={(e) => setSearchWord(e.target.value)}
                placeholder="Enter a word to look up..."
                className="pl-10"
              />
            </div>
            <Button type="submit" disabled={isLoading || !searchWord.trim()}>
              {isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : "Search"}
            </Button>
          </div>
        </form>

        {/* Recent Searches */}
        {recentSearches.length > 0 && !results && !error && (
          <Card className="mb-6">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Recent Searches</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-2">
                {recentSearches.map((word) => (
                  <Button
                    key={word}
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setSearchWord(word);
                      searchDictionary(word);
                    }}
                  >
                    {word}
                  </Button>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Error State */}
        <AnimatePresence>
          {error && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
            >
              <Card className="border-amber-200 bg-amber-50 dark:bg-amber-950/20">
                <CardContent className="p-6 text-center">
                  <BookOpen className="h-12 w-12 mx-auto mb-4 text-amber-500" />
                  <p className="text-amber-700 dark:text-amber-400">{error}</p>
                  <p className="text-sm text-muted-foreground mt-2">
                    Try checking your spelling or search for a different word
                  </p>
                </CardContent>
              </Card>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Results */}
        <AnimatePresence>
          {results && results.map((entry, entryIndex) => (
            <motion.div
              key={entryIndex}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: entryIndex * 0.1 }}
            >
              <Card className="mb-6">
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div>
                      <CardTitle className="text-3xl font-bold">{entry.word}</CardTitle>
                      {entry.phonetic && (
                        <p className="text-lg text-muted-foreground mt-1">{entry.phonetic}</p>
                      )}
                    </div>
                    {getAudioUrl(entry.phonetics) && (
                      <Button
                        variant="outline"
                        size="icon"
                        onClick={() => playAudio(getAudioUrl(entry.phonetics))}
                      >
                        <Volume2 className="h-5 w-5" />
                      </Button>
                    )}
                  </div>
                </CardHeader>
                <CardContent className="space-y-6">
                  {entry.meanings.map((meaning, meaningIndex) => (
                    <div key={meaningIndex}>
                      <Badge variant="secondary" className="mb-3 capitalize">
                        {meaning.partOfSpeech}
                      </Badge>
                      
                      <ol className="list-decimal list-inside space-y-3">
                        {meaning.definitions.slice(0, 5).map((def, defIndex) => (
                          <li key={defIndex} className="text-foreground">
                            <span>{def.definition}</span>
                            {def.example && (
                              <p className="ml-5 mt-1 text-muted-foreground italic">
                                "{def.example}"
                              </p>
                            )}
                          </li>
                        ))}
                      </ol>

                      {meaning.synonyms && meaning.synonyms.length > 0 && (
                        <div className="mt-4">
                          <p className="text-sm font-medium text-muted-foreground mb-2">Synonyms</p>
                          <div className="flex flex-wrap gap-2">
                            {meaning.synonyms.slice(0, 8).map((syn) => (
                              <Button
                                key={syn}
                                variant="outline"
                                size="sm"
                                className="text-xs"
                                onClick={() => {
                                  setSearchWord(syn);
                                  searchDictionary(syn);
                                }}
                              >
                                {syn}
                              </Button>
                            ))}
                          </div>
                        </div>
                      )}

                      {meaning.antonyms && meaning.antonyms.length > 0 && (
                        <div className="mt-4">
                          <p className="text-sm font-medium text-muted-foreground mb-2">Antonyms</p>
                          <div className="flex flex-wrap gap-2">
                            {meaning.antonyms.slice(0, 8).map((ant) => (
                              <Button
                                key={ant}
                                variant="outline"
                                size="sm"
                                className="text-xs"
                                onClick={() => {
                                  setSearchWord(ant);
                                  searchDictionary(ant);
                                }}
                              >
                                {ant}
                              </Button>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  ))}

                  {entry.origin && (
                    <div className="pt-4 border-t">
                      <p className="text-sm font-medium text-muted-foreground mb-1">Origin</p>
                      <p className="text-sm">{entry.origin}</p>
                    </div>
                  )}

                  {entry.sourceUrls && entry.sourceUrls.length > 0 && (
                    <div className="pt-4 border-t">
                      <a
                        href={entry.sourceUrls[0]}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-sm text-primary hover:underline flex items-center gap-1"
                      >
                        View source <ExternalLink className="h-3 w-3" />
                      </a>
                    </div>
                  )}
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </AnimatePresence>

        {/* Empty State */}
        {!results && !error && !isLoading && (
          <Card>
            <CardContent className="p-12 text-center">
              <BookOpen className="h-16 w-16 mx-auto mb-4 text-muted-foreground/50" />
              <h3 className="text-lg font-medium mb-2">Look up any English word</h3>
              <p className="text-muted-foreground text-sm max-w-md mx-auto">
                Get definitions, pronunciation, examples, synonyms, and antonyms to build your vocabulary for standardized tests
              </p>
            </CardContent>
          </Card>
        )}
      </div>
    </SidebarLayout>
  );
}
