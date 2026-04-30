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
