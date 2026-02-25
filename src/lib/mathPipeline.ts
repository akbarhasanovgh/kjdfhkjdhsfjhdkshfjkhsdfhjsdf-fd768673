
import { processContent, type ProcessedContent, detectContentType } from "./contentPipeline";

/**
 * Enhanced Math Normalization Pipeline
 * Focuses on converting specific CB patterns to clean LaTeX for KaTeX.
 */

export interface NormalizedMath {
  latex: string;
  isBlock: boolean;
  warnings: string[];
}

/**
 * Normalize mathematical expressions from College Board format to LaTeX.
 */
export function normalizeMath(input: string): NormalizedMath {
  const warnings: string[] = [];
  let text = input;

  if (!text) return { latex: "", isBlock: false, warnings: ["Empty input"] };

  // 1. Basic cleanup
  // Replace minus sign unicode variants with standard hyphen for parsing
  text = text.replace(/−/g, "-").replace(/–/g, "-");
  
  // Remove excessive whitespace inside parentheses at edges: "( x )" -> "(x)"
  text = text.replace(/\(\s+/g, "(").replace(/\s+\)/g, ")");

  // Specific fix for "number variable" spacing inside parens: "(15 w)" -> "(15w)"
  // We use a broader regex to catch it even if edges were already cleaned
  text = text.replace(/\(\s*(\d+)\s+([a-zA-Z])\s*\)/g, "($1$2)");

  // 2. Convert specific patterns to LaTeX

  // Fractions: (a/b) -> \frac{a}{b}
  text = text.replace(/\((\s*[a-zA-Z0-9\+\-\.]+\s*)\/(\s*[a-zA-Z0-9\+\-\.]+\s*)\)/g, "\\frac{$1}{$2}");

  // Superscripts: ^(exp) -> ^{exp}
  text = text.replace(/\^\(([^)]+)\)/g, "^{$1}");

  // Superscripts without parens: ^2 -> ^{2} (standardize)
  text = text.replace(/\^([0-9]+|[a-zA-Z])/g, "^{$1}");

  // Square roots: √(x) -> \sqrt{x}
  text = text.replace(/√\(([^)]+)\)/g, "\\sqrt{$1}");
  text = text.replace(/√([0-9a-zA-Z]+)/g, "\\sqrt{$1}");

  // 3. Detect text-based math descriptions and warn
  const textMathPatterns = [
    /\b(one|two|three|four|five|six|seven|eight|nine|ten)\s+(half|third|fourth|fifth|sixth|seventh|eighth|ninth|tenth)s?\b/i,
    /\bsquare root of\b/i,
    /\bdivided by\b/i,
    /\bplus\b/i,
    /\bminus\b/i,
    /\btimes\b/i
  ];

  for (const pattern of textMathPatterns) {
    if (pattern.test(text)) {
      warnings.push(`Detected text-based math description: "${text.match(pattern)?.[0]}"`);
    }
  }

  // 4. Handle MathML if present
  if (text.includes("<math")) {
    text = text.replace(/<math[^>]*alttext="([^"]*)"[^>]*>[\s\S]*?<\/math>/gi, "$1");
  }

  // 5. Wrap in delimiters if not already present
  let isBlock = false;
  const hasBlockDelim = /^\s*(\$\$|\\\[).+(\$\$|\\\])\s*$/.test(text);
  const hasInlineDelim = /^\s*(\$|\\\().+(\$|\\\))\s*$/.test(text);

  if (!hasBlockDelim && !hasInlineDelim) {
    // Only wrap if it looks like math (has numbers, operators, variables)
    // and isn't just a plain sentence.
    const isMathy = /[0-9=+\-^\\\/]/.test(text) && !/^[A-Z][a-z]+/.test(text); 
    
    if (isMathy) {
       text = `$${text}$`;
    }
  }

  // Check if it ended up being a block
  isBlock = text.startsWith("$$") || text.startsWith("\\[");

  return { latex: text, isBlock, warnings };
}
