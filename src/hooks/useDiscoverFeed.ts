// useDiscoverFeed — fetches the mixed Memlar/Discover feed (admin memes +
// Wikipedia + curated topics) from the `discover-feed` edge function.

import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { StoryGloss } from "@/hooks/useAiStories";

export type DiscoverSection =
  | { type: "heading"; level: 2 | 3; text: string }
  | { type: "paragraph"; text: string }
  | { type: "image"; src: string; caption: string };

export interface DiscoverItem {
  kind: "meme" | "wiki";
  id: string;
  title: string;
  image: string | null;
  summary: string | null;
  body: string;
  sections: DiscoverSection[];
  hashtags: string[];
  glosses: StoryGloss[];
  source_url: string | null;
  source_label: string;
  view_count: number;
}

export interface DiscoverFeed {
  items: DiscoverItem[];
  tags: string[];
}

export function useDiscoverFeed(opts?: { tag?: string | null; seed?: number }) {
  const tag = opts?.tag ?? null;
  const seed = opts?.seed ?? 1;
  return useQuery({
    queryKey: ["discover-feed", tag, seed],
    queryFn: async (): Promise<DiscoverFeed> => {
      const { data, error } = await supabase.functions.invoke("discover-feed", {
        body: { tag, seed, limit: 16 },
      });
      if (error) throw error;
      return {
        items: (data?.items ?? []) as DiscoverItem[],
        tags: (data?.tags ?? []) as string[],
      };
    },
    staleTime: 5 * 60 * 1000,
  });
}

// Returns ALL 500+ topic stubs as a lightweight catalog (no Wikipedia fetch).
export function useDiscoverTitles(opts?: { tag?: string | null }) {
  const tag = opts?.tag ?? null;
  return useQuery({
    queryKey: ["discover-titles", "v2", tag],
    queryFn: async (): Promise<DiscoverFeed> => {
      const { data, error } = await supabase.functions.invoke("discover-feed", {
        body: { mode: "titles", tag },
      });
      if (error) throw error;
      return {
        items: (data?.items ?? []) as DiscoverItem[],
        tags: (data?.tags ?? []) as string[],
      };
    },
    staleTime: 60 * 60 * 1000,
  });
}

// Fetches a single full Wikipedia article on demand.
export function useDiscoverDetail(title: string | null) {
  return useQuery({
    queryKey: ["discover-detail", title],
    enabled: !!title,
    queryFn: async (): Promise<DiscoverItem | null> => {
      const { data, error } = await supabase.functions.invoke("discover-feed", {
        body: { mode: "detail", title },
      });
      if (error) throw error;
      return (data?.item ?? null) as DiscoverItem | null;
    },
    staleTime: 30 * 60 * 1000,
  });
}

// Batch lightweight thumbnails (image + short description) for cards in the
// viewport. Used by the virtualized grid as the user scrolls.
export interface DiscoverThumb {
  title: string;
  image: string | null;
  summary: string | null;
}
export function useDiscoverThumbs(titles: string[]) {
  const key = titles.slice().sort().join("|");
  return useQuery({
    queryKey: ["discover-thumbs", key],
    enabled: titles.length > 0,
    queryFn: async (): Promise<DiscoverThumb[]> => {
      const { data, error } = await supabase.functions.invoke("discover-feed", {
        body: { mode: "summary", titles },
      });
      if (error) throw error;
      return (data?.items ?? []) as DiscoverThumb[];
    },
    staleTime: 60 * 60 * 1000,
    gcTime: 24 * 60 * 60 * 1000,
  });
}
