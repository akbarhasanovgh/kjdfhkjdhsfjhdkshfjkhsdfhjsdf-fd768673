
-- Create research collections table
CREATE TABLE public.research_collections (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  name TEXT NOT NULL,
  description TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Create research collection items table
CREATE TABLE public.research_collection_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  collection_id UUID NOT NULL REFERENCES public.research_collections(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  wikipedia_url TEXT,
  snippet TEXT,
  thumbnail_url TEXT,
  pageid INTEGER,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.research_collections ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.research_collection_items ENABLE ROW LEVEL SECURITY;

-- RLS policies for research_collections
CREATE POLICY "Users can view their own collections"
  ON public.research_collections FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own collections"
  ON public.research_collections FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own collections"
  ON public.research_collections FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own collections"
  ON public.research_collections FOR DELETE
  USING (auth.uid() = user_id);

-- RLS policies for research_collection_items (via collection ownership)
CREATE POLICY "Users can view items in their collections"
  ON public.research_collection_items FOR SELECT
  USING (EXISTS (
    SELECT 1 FROM public.research_collections
    WHERE id = collection_id AND user_id = auth.uid()
  ));

CREATE POLICY "Users can add items to their collections"
  ON public.research_collection_items FOR INSERT
  WITH CHECK (EXISTS (
    SELECT 1 FROM public.research_collections
    WHERE id = collection_id AND user_id = auth.uid()
  ));

CREATE POLICY "Users can update items in their collections"
  ON public.research_collection_items FOR UPDATE
  USING (EXISTS (
    SELECT 1 FROM public.research_collections
    WHERE id = collection_id AND user_id = auth.uid()
  ));

CREATE POLICY "Users can delete items from their collections"
  ON public.research_collection_items FOR DELETE
  USING (EXISTS (
    SELECT 1 FROM public.research_collections
    WHERE id = collection_id AND user_id = auth.uid()
  ));

-- Trigger for updated_at on collections
CREATE TRIGGER update_research_collections_updated_at
  BEFORE UPDATE ON public.research_collections
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();
