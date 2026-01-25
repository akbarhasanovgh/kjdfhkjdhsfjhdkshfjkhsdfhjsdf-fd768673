import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { SidebarLayout } from "@/components/SidebarLayout";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { motion } from "framer-motion";
import { 
  Headphones, Play, Search, ChevronRight, Loader2, Sparkles 
} from "lucide-react";
import { usePodcastSeries, usePodcastCategories, PODCAST_CATEGORIES } from "@/hooks/usePodcastSeries";
import { supabase } from "@/integrations/supabase/client";
import { Link } from "react-router-dom";

// Fetch episode counts for all series
function useSeriesEpisodeCounts() {
  return useQuery({
    queryKey: ["podcast-episode-counts"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("podcast_episodes")
        .select("series_id");

      if (error) throw error;

      const counts: Record<string, number> = {};
      data.forEach((episode) => {
        counts[episode.series_id] = (counts[episode.series_id] || 0) + 1;
      });
      return counts;
    },
  });
}

export default function PodcastsPageNew() {
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");
  
  const { data: series, isLoading } = usePodcastSeries(selectedCategory === "All" ? undefined : selectedCategory);
  const { data: existingCategories } = usePodcastCategories();
  const { data: episodeCounts } = useSeriesEpisodeCounts();

  // Build dynamic category list from existing data
  const allCategories = ["All", ...(existingCategories || [])];

  // Filter series
  const filteredSeries = (series || []).filter((s) => {
    const matchesSearch = s.title.toLowerCase().includes(search.toLowerCase()) ||
      (s.description || "").toLowerCase().includes(search.toLowerCase());
    return matchesSearch;
  });

  const getEpisodeCount = (seriesId: string) => episodeCounts?.[seriesId] || 0;

  return (
    <SidebarLayout>
      <div className="p-6 max-w-7xl mx-auto">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2 bg-primary/10 rounded-lg">
              <Headphones className="h-8 w-8 text-primary" />
            </div>
            <div>
              <h1 className="text-3xl font-bold">Podcasts</h1>
              <p className="text-muted-foreground">
                Watch educational podcasts and take notes
              </p>
            </div>
          </div>
        </motion.div>

        {/* Search and Filters */}
        <div className="flex flex-wrap gap-4 items-center mb-6">
          <div className="relative flex-1 min-w-[250px]">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search podcasts..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-10"
            />
          </div>
          <div className="flex gap-2 flex-wrap">
            {allCategories.map((cat) => (
              <Button
                key={cat}
                variant={selectedCategory === cat ? "default" : "outline"}
                size="sm"
                onClick={() => setSelectedCategory(cat)}
              >
                {cat}
              </Button>
            ))}
          </div>
        </div>

        {/* Loading State */}
        {isLoading && (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        )}

        {/* Podcast Series Grid */}
        {!isLoading && filteredSeries.length > 0 && (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {filteredSeries.map((podcast, i) => (
              <motion.div
                key={podcast.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.05 }}
              >
                <Link to={`/podcasts/${podcast.id}`}>
                  <Card className="overflow-hidden hover:shadow-lg transition-all group cursor-pointer h-full">
                    <div className="aspect-video relative overflow-hidden bg-muted">
                      {podcast.thumbnail_url ? (
                        <img
                          src={podcast.thumbnail_url}
                          alt={podcast.title}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-primary/20 to-primary/5">
                          <Headphones className="h-12 w-12 text-primary/50" />
                        </div>
                      )}
                      <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                        <div className="bg-white rounded-full p-4">
                          <Play className="h-8 w-8 text-primary fill-current" />
                        </div>
                      </div>
                    </div>
                    <CardContent className="p-4">
                      <h3 className="font-semibold text-lg mb-1 line-clamp-2 group-hover:text-primary transition-colors">
                        {podcast.title}
                      </h3>
                      <p className="text-sm text-muted-foreground mb-3 line-clamp-2">
                        {podcast.description || "No description available"}
                      </p>
                      <div className="flex flex-wrap gap-2 mb-3">
                        <Badge variant="outline">{podcast.category}</Badge>
                        <Badge variant="secondary">
                          {getEpisodeCount(podcast.id)} episodes
                        </Badge>
                      </div>
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-muted-foreground">{podcast.channel_title || "Unknown"}</span>
                        <ChevronRight className="h-4 w-4 text-primary" />
                      </div>
                    </CardContent>
                  </Card>
                </Link>
              </motion.div>
            ))}
          </div>
        )}

        {/* Empty State */}
        {!isLoading && filteredSeries.length === 0 && (
          <Card>
            <CardContent className="p-12 text-center">
              <Headphones className="h-12 w-12 mx-auto mb-4 text-muted-foreground/50" />
              <p className="text-muted-foreground">
                {series?.length === 0 
                  ? "No podcasts added yet. Add podcasts from the admin panel."
                  : "No podcasts found matching your search."
                }
              </p>
            </CardContent>
          </Card>
        )}

        {/* Coming Soon Notice */}
        <Card className="bg-gradient-to-r from-primary/5 to-primary/10 border-primary/20 mt-8">
          <CardContent className="p-6">
            <div className="flex items-start gap-4">
              <div className="p-3 bg-primary/10 rounded-lg">
                <Sparkles className="h-6 w-6 text-primary" />
              </div>
              <div>
                <h3 className="font-semibold mb-1">More Podcasts Coming Soon!</h3>
                <p className="text-sm text-muted-foreground">
                  We're adding new podcast series regularly. Check back soon for more content.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </SidebarLayout>
  );
}
