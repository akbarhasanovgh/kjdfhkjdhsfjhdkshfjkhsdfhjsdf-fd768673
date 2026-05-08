// WordPopover — Apple-style hover/tap popover that appears on underlined
// vocabulary words inside an AI story. Shows: image (if cached), IPA,
// definition (EN), Uzbek translation, example sentence, and a "Listen"
// button powered by the browser's free Web Speech API.

import { memo, useCallback, useState } from "react";
import { Volume2, BookmarkPlus, Check, ImageIcon } from "lucide-react";
import { useFlashcardImage } from "@/hooks/useFlashcardImage";
import {
  HoverCard,
  HoverCardContent,
  HoverCardTrigger,
} from "@/components/ui/hover-card";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { useResponsive } from "@/hooks/useResponsive";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { StoryGloss } from "@/hooks/useAiStories";

interface Props {
  display: string; // the inflected form as it appears in the story
  gloss: StoryGloss;
  onMarkLearned?: (lemma: string) => void;
  isLearned?: boolean;
}

function speak(text: string) {
  try {
    if (!("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = "en-US";
    u.rate = 0.92;
    u.pitch = 1;
    window.speechSynthesis.speak(u);
  } catch {
    /* ignore */
  }
}

const PopoverBody = memo(function PopoverBody({
  gloss,
  isLearned,
  onMarkLearned,
}: {
  gloss: StoryGloss;
  isLearned: boolean;
  onMarkLearned: () => void;
}) {
  // Lazy: PopoverBody only mounts when the user opens the popover, so this
  // call doesn't fire for every underlined word in the story.
  const { url: fetchedImage, loading: imageLoading } = useFlashcardImage({
    term: gloss.word,
    definition: gloss.definition_en,
    example: gloss.example,
    vocabWordId: gloss.vocab_word_id ?? null,
  });
  const imageUrl = gloss.image_url || fetchedImage;

  return (
    <div className="space-y-3">
      {imageUrl ? (
        <div className="relative -mx-4 -mt-4 aspect-[16/9] overflow-hidden rounded-t-xl bg-muted">
          <img
            src={imageUrl}
            alt={gloss.word}
            className="w-full h-full object-cover"
            loading="lazy"
            decoding="async"
          />
        </div>
      ) : imageLoading ? (
        <div className="relative -mx-4 -mt-4 aspect-[16/9] overflow-hidden rounded-t-xl bg-muted flex items-center justify-center">
          <ImageIcon className="h-6 w-6 text-muted-foreground/40 animate-pulse" />
        </div>
      ) : null}

      <div className="space-y-1">
        <div className="flex items-baseline gap-2 flex-wrap">
          <h4 className="text-base font-semibold tracking-tight capitalize">
            {gloss.word}
          </h4>
          {gloss.ipa && (
            <span className="text-xs text-muted-foreground font-mono">
              {gloss.ipa}
            </span>
          )}
          <Button
            variant="ghost"
            size="icon"
            className="h-6 w-6 ml-auto rounded-full"
            onClick={() => speak(gloss.word)}
            aria-label="Listen"
          >
            <Volume2 className="h-3.5 w-3.5" />
          </Button>
        </div>

        {gloss.translation_uz && (
          <p className="text-sm text-primary font-medium">
            {gloss.translation_uz}
          </p>
        )}
      </div>

      {gloss.definition_en && (
        <p className="text-sm text-foreground/80 leading-snug">
          {gloss.definition_en}
        </p>
      )}

      {gloss.example && (
        <div className="rounded-xl bg-muted/50 px-3 py-2">
          <p className="text-xs italic text-muted-foreground leading-relaxed">
            "{gloss.example}"
          </p>
        </div>
      )}

      <Button
        variant={isLearned ? "secondary" : "outline"}
        size="sm"
        className="w-full rounded-full text-xs h-8"
        onClick={onMarkLearned}
        disabled={isLearned}
      >
        {isLearned
          ? (
            <>
              <Check className="h-3 w-3 mr-1" /> O'rganildi
            </>
          )
          : (
            <>
              <BookmarkPlus className="h-3 w-3 mr-1" /> Belgilash
            </>
          )}
      </Button>
    </div>
  );
});

export const WordPopover = memo(function WordPopover({
  display,
  gloss,
  onMarkLearned,
  isLearned = false,
}: Props) {
  const { isMobile } = useResponsive();
  const [open, setOpen] = useState(false);

  const handleMark = useCallback(() => {
    onMarkLearned?.(gloss.word);
    speak(gloss.word);
  }, [gloss.word, onMarkLearned]);

  const triggerClassName = cn(
    "relative inline cursor-help",
    "underline decoration-dotted underline-offset-[5px]",
    "decoration-foreground/40 hover:decoration-foreground",
    "transition-colors duration-150",
    isLearned && "decoration-emerald-500/60 hover:decoration-emerald-500",
  );

  if (isMobile) {
    return (
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <button
            type="button"
            className={triggerClassName}
            onClick={() => speak(gloss.word)}
          >
            {display}
          </button>
        </PopoverTrigger>
        <PopoverContent
          side="top"
          align="center"
          className="w-72 rounded-2xl p-4 shadow-xl border-border/60 bg-card/95 backdrop-blur-xl"
        >
          <PopoverBody
            gloss={gloss}
            isLearned={isLearned}
            onMarkLearned={handleMark}
          />
        </PopoverContent>
      </Popover>
    );
  }

  return (
    <HoverCard openDelay={120} closeDelay={80}>
      <HoverCardTrigger asChild>
        <button
          type="button"
          className={triggerClassName}
          onClick={() => speak(gloss.word)}
        >
          {display}
        </button>
      </HoverCardTrigger>
      <HoverCardContent
        side="top"
        align="center"
        className="w-80 rounded-2xl p-4 shadow-xl border-border/60 bg-card/95 backdrop-blur-xl"
      >
        <PopoverBody
          gloss={gloss}
          isLearned={isLearned}
          onMarkLearned={handleMark}
        />
      </HoverCardContent>
    </HoverCard>
  );
});
