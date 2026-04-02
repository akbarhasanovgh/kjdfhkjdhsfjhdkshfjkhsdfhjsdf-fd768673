

# Fix SAT Math Question Formatting

## Problem
The College Board API returns questions as HTML with math markup (MathJax spans, special HTML entities). The current `stripHtml` function strips ALL HTML indiscriminately, destroying math formatting. This causes:
- Equations merging into single lines: `8 x + 7 y = 9 24 x + 21 y = 27` instead of two separate equations
- Fractions becoming unreadable: `r,-8r7+97` instead of `(r, -8r/7 + 97)`
- Variables and operators losing spacing and structure
- Answer options becoming garbled

## Solution
Replace `stripHtml` with a smarter `convertCBHtml` function that preserves math structure by converting College Board's HTML math markup into LaTeX notation that KaTeX can render.

## Technical Changes

### 1. Rewrite `stripHtml` in `src/hooks/useCollegeBoard.ts`

Create a new `convertCBHtml(html)` function that:
- Detects MathJax/MathML spans (CB uses `<span class="mjx-...">` and `<math>` elements)
- Converts common HTML math patterns to LaTeX: fractions (`<sup>/<sub>` pairs to `\frac{}{}`), exponents, radicals
- Preserves line breaks between equations (CB uses `<br>`, `<p>`, `<div>` to separate equations in systems)
- Converts `<table>` structures (used for systems of equations) into `\begin{cases}...\end{cases}` or separate lines with `\\`
- Falls back to plain text extraction for non-math content
- Wraps detected math expressions in `\(` and `\)` delimiters so MathRenderer/KaTeX picks them up

Key conversions:
- `<span class="fraction">` or `<sup>num</sup>/<sub>den</sub>` → `\frac{num}{den}`
- `<sup>exp</sup>` (exponents) → `^{exp}`
- `<sub>sub</sub>` (subscripts) → `_{sub}`
- `√` or radical HTML → `\sqrt{}`
- System-of-equations tables/divs → newline-separated equations
- Parenthetical coordinates like `(3 comma 2)` → preserved as-is (readable English)

### 2. Update `normalizeDetail` in `src/hooks/useCollegeBoard.ts`

Replace all `stripHtml(...)` calls with `convertCBHtml(...)` for `stem`, `stimulus`, `options`, and `rationale`.

### 3. Minor update to `MathRenderer` in `src/components/learning/MathRenderer.tsx`

- Add support for `\n` → `<br/>` conversion so multi-line equations display properly
- Ensure the component handles the new LaTeX-wrapped output correctly

## Files to Modify
- `src/hooks/useCollegeBoard.ts` — Replace `stripHtml` with math-aware `convertCBHtml`
- `src/components/learning/MathRenderer.tsx` — Add newline/multi-equation support

