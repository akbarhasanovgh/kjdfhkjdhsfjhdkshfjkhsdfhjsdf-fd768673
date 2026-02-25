import { useMemo } from "react";
import { processContent, type ProcessedContent } from "@/lib/contentPipeline";
import { normalizeMath } from "@/lib/mathPipeline";
import { MathRenderer } from "./MathRenderer";

interface QuestionContentProps {
  /** Raw content from CB API (string, array, or object) */
  content: unknown;
  /** Optional CSS class */
  className?: string;
  /** Fallback text if content is empty/broken */
  fallback?: string;
  /** If true, render as inline <span> instead of block <div> */
  inline?: boolean;
}

/**
 * Safely renders raw CB API content through the full pipeline:
 * detect → normalize → sanitize → math normalize → render.
 *
 * Shows fallback text + dev warnings when content is empty/broken.
 */
export function QuestionContent({
  content,
  className,
  fallback = "Content unavailable",
  inline = false,
}: QuestionContentProps) {
  const processed: ProcessedContent = useMemo(() => processContent(content), [content]);

  // Handle math normalization specifically for text content that looks like math
  // This is a layer on top of the general content processing
  const displayContent = useMemo(() => {
    if (processed.isEmpty) return null;

    // Check if the plain text content looks like it needs math normalization
    // This is useful for "plain_text" content types that are actually math formulas
    if (processed.contentType === "plain_text" || processed.contentType === "mathml") {
       const mathResult = normalizeMath(processed.plainText);
       // If it was transformed into latex (wrapped in $), return that
       // Otherwise return the safe html
       if (mathResult.latex !== processed.plainText) {
         return mathResult.latex; 
       }
    }
    
    return null;
  }, [processed]);


  // Empty or broken content
  if (processed.isEmpty) {
    return (
      <span className={className}>
        <span className="text-muted-foreground italic">{fallback}</span>
        {import.meta.env.DEV && processed.warnings.length > 0 && (
          <span className="block text-xs text-destructive mt-1">
            ⚠ {processed.warnings.join("; ")}
          </span>
        )}
      </span>
    );
  }
  
  // If we have a math-normalized version, render it via MathRenderer
  if (displayContent) {
      const Tag = inline ? "span" : "div";
      return (
        <Tag className={className}>
            <MathRenderer text={displayContent} />
             {import.meta.env.DEV && processed.warnings.length > 0 && (
                <span className="block text-xs text-destructive mt-1">
                  ⚠ {processed.warnings.join("; ")}
                </span>
              )}
        </Tag>
      )
  }

  // If content is plain text (no HTML tags after sanitization), use MathRenderer
  // MathRenderer handles LaTeX, which is common in math questions
  const hasHtmlTags = /<[a-z][a-z0-9]*[\s>]/i.test(processed.safeHtml);

  if (!hasHtmlTags) {
    const Tag = inline ? "span" : "div";
    // We run normalizeMath on the plain text to catch any missed inline math
    // like "x + y" that wasn't caught by the specific check above
    const mathResult = normalizeMath(processed.plainText);
    const textToRender = mathResult.latex; // This will have $...$ if mathy

    return (
      <Tag className={className}>
        <MathRenderer text={textToRender} />
        {import.meta.env.DEV && processed.warnings.length > 0 && (
          <span className="block text-xs text-destructive mt-1">
            ⚠ {processed.warnings.join("; ")}
          </span>
        )}
      </Tag>
    );
  }

  // HTML content — render sanitized HTML
  const Tag = inline ? "span" : "div";
  return (
    <Tag className={className}>
      <MathRenderer text={processed.safeHtml} />
      {import.meta.env.DEV && processed.warnings.length > 0 && (
        <span className="block text-xs text-destructive mt-1">
          ⚠ {processed.warnings.join("; ")}
        </span>
      )}
    </Tag>
  );
}
