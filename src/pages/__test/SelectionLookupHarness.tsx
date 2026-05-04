// Test-only harness that mounts StorySelectionLookup against a controlled
// scrollable container. Used by Playwright e2e tests — DO NOT link from UI.
import { useRef } from "react";
import { StorySelectionLookup } from "@/components/experiments/StorySelectionLookup";

// Override the network-bound vocabulary helpers so the harness has zero
// network dependency. We can't patch the imported module easily, so the
// fixture relies on the popup's compact (non-expanded) state for its core
// assertion, plus the synthetic `getVocabGloss` to fill the expanded card
// instantly with offline data.

const PARAGRAPH = `
Heidi is a work of children's fiction published in 1881 by Swiss author Johanna Spyri.
The novel is about the events in the life of a young girl in her grandfather's care
in the Swiss Alps. It was written as a book for children and those who love children.
It is one of the best-known works of Swiss literature. Heidi enjoyed great popularity
and the book was translated into more than 50 languages.
`.trim();

export default function SelectionLookupHarness() {
  const containerRef = useRef<HTMLDivElement>(null);

  return (
    <div className="min-h-screen bg-background text-foreground p-4">
      <h1 className="text-lg font-semibold mb-4">Selection Lookup Harness</h1>
      <div
        ref={containerRef}
        data-testid="reader-container"
        className="relative mx-auto max-w-2xl h-[400px] overflow-y-auto rounded-2xl border border-border bg-card p-6"
      >
        <p data-testid="passage" className="text-base leading-relaxed select-text">
          {PARAGRAPH}
        </p>
        <StorySelectionLookup
          containerRef={containerRef}
          examType="sat"
          sourceContext="harness"
          getVocabGloss={(word) => ({
            word,
            translation_uz: "tarjima",
            definition_en: "A test definition for offline e2e.",
            example: `An example sentence with ${word}.`,
            ipa: "/test/",
            image_url: "",
            vocab_word_id: null,
          } as any)}
        />
      </div>
      <p className="text-xs text-muted-foreground mt-4">
        Select any word in the passage to trigger the popup.
      </p>
    </div>
  );
}
