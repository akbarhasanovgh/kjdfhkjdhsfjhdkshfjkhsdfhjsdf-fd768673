// PreGenerateImagesButton — admin tool that pre-generates AI illustrations for
// every word in a vocab set. Skips words already cached in `vocabulary_images`,
// runs N parallel calls to the `flashcard-image` edge function with throttling,
// and shows live progress. The cache is shared across users — once seeded, all
// learners see the same illustration for free.

import { useState } from "react";
import { Sparkles, Loader2, X } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { supabase } from "@/integrations/supabase/client";
import { cn } from "@/lib/utils";

interface VocabWord {
  id: string;
  word: string;
  definition: string;
  example_sentence: string | null;
  part_of_speech: string | null;
}

interface Props {
  setId: string;
  setName: string;
  className?: string;
}

const PARALLEL = 4; // concurrent edge-function calls
const THROTTLE_MS = 250; // small gap between request bursts to be gentle on AI gateway

// Same normalization used by client + server for the cache key.
const STOPWORDS = new Set([
  "the","a","an","of","to","in","on","at","by","for","with","and","or","but",
  "is","are","was","were","be","been","being","as","that","this","these",
  "those","it","its","such","any","some","from","into","than