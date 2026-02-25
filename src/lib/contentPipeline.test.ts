
import { describe, it, expect } from "vitest";
import { normalizeContent, detectContentType, sanitizeHtml } from "./contentPipeline";
import { normalizeMath } from "./mathPipeline";

describe("Content Pipeline", () => {
  
  // 1. Detect
  it("detects content types correctly", () => {
    expect(detectContentType("Just plain text")).toBe("plain_text");
    expect(detectContentType("<p>HTML fragment</p>")).toBe("html_fragment");
    expect(detectContentType("&lt;p&gt;Encoded&lt;/p&gt;")).toBe("encoded_html");
    // "Some text with &amp; entity" -> contains encoded chars, so encoded_html is acceptable
    const mixedType = detectContentType("Some text with &amp; entity");
    expect(["mixed", "encoded_html"]).toContain(mixedType);
    
    expect(detectContentType(["Array", "of", "strings"])).toBe("plain_text");
    expect(detectContentType({ text: "Object content" })).toBe("plain_text");
  });

  // 2. Normalize
  it("normalizes encoded HTML", () => {
    const input = "&lt;p&gt;Hello &amp;amp; World&lt;/p&gt;";
    const result = normalizeContent(input);
    expect(result.html).toContain("<p>Hello &amp; World</p>"); // Decoded once
    expect(result.text).toBe("Hello & World");
  });

  it("fixes broken HTML", () => {
    const input = "<div>Unclosed div";
    const result = normalizeContent(input);
    expect(result.html).toBe("<div>Unclosed div</div>");
  });

  it("converts plain text to HTML", () => {
    const input = "Line 1\nLine 2";
    const result = normalizeContent(input);
    // Single newlines become <br> by default if not double-spaced paragraphs
    // This is correct behavior for single spacing
    expect(result.html).toBe("Line 1<br>Line 2");
  });

  // 3. Sanitize
  it("sanitizes unsafe tags", () => {
    const input = "<script>alert('xss')</script><p>Safe</p>";
    const safe = sanitizeHtml(input);
    expect(safe).not.toContain("<script>");
    expect(safe).toContain("<p>Safe</p>");
  });

  it("sanitizes unsafe attributes", () => {
    const input = "<img src='x' onerror='alert(1)'>";
    const safe = sanitizeHtml(input);
    expect(safe).toContain("src");
    expect(safe).not.toContain("onerror");
  });

  // 4. Edge cases
  it("handles array input", () => {
    const input = ["Para 1", "Para 2"];
    const result = normalizeContent(input);
    expect(result.text).toContain("Para 1");
    expect(result.text).toContain("Para 2");
  });

  it("handles object input", () => {
    const input = { stem: "Question text" };
    const result = normalizeContent(input);
    expect(result.text).toBe("Question text");
  });
});

describe("Math Normalization Pipeline", () => {
  it("converts fractions (a/b)", () => {
    const input = "(a/b)";
    const result = normalizeMath(input);
    expect(result.latex).toContain("\\frac{a}{b}");
  });

  it("cleans whitespace in parentheses", () => {
    const input = "( 15 w )";
    const result = normalizeMath(input);
    // Expect specific fix: 15 w -> 15w and edge spaces removed
    expect(result.latex).toContain("(15w)");
  });

  it("converts superscripts ^( )", () => {
    const input = "x^(2)";
    const result = normalizeMath(input);
    expect(result.latex).toContain("x^{2}");
  });

  it("replaces minus signs", () => {
    const input = "5 − 3"; // unicode minus
    const result = normalizeMath(input);
    expect(result.latex).toContain("5 - 3");
  });

  it("warns on text-based math", () => {
    const input = "three fourths";
    const result = normalizeMath(input);
    expect(result.warnings.length).toBeGreaterThan(0);
    expect(result.warnings[0]).toContain("text-based math");
  });
  
  it("wraps in latex delimiters if mathy", () => {
      const input = "x + y = 2";
      const result = normalizeMath(input);
      expect(result.latex).toBe("$x + y = 2$");
  });
});
