
Goal: make EduPath branding render reliably in both PNG and ZIP exports in light and dark mode, fixing the current “white rectangle instead of logo” problem.

1. Root cause
- The export code in `src/lib/boardExport.ts` loads `edupath-logo.png` and creates a recolored canvas variant with `globalCompositeOperation = 'source-in'`.
- That recoloring approach is likely flattening the PNG into a solid box when exported, which matches your symptom exactly: text shows, but the logo area becomes a white rectangle.
- In the rest of the app, the logo is used directly as an image and theme handling is done visually (`dark:invert`), not by repainting the PNG pixels in canvas.

2. What to change
- Remove the current `getLogoVariant()` recolor pipeline from `src/lib/boardExport.ts`.
- Replace it with a more reliable export-safe approach:
  - draw the original logo image directly onto the export canvas
  - keep the small branded badge behind it for visibility
  - add theme-aware fallback styling around the logo so it stays visible in both modes
- If theme adaptation is still needed, use a safer canvas treatment only around the badge/background, not by repainting the logo asset itself.

3. Recommended implementation
- Keep `loadLogo()` and image caching.
- Simplify `drawBranding()`:
  - use the original logo image directly with `ctx.drawImage(logo, ...)`
  - keep the existing badge container and border
  - tune badge colors for strong contrast in both light/dark exports
- Add a defensive logo-render check:
  - if `logo.naturalWidth` or `logo.naturalHeight` is missing, skip only the logo image but still render the text badge
  - avoid generating broken logo variants into cache
- Keep branding placement in the reserved footer area so it never overlaps user content.

4. ZIP export impact
- No separate ZIP-specific branding logic is needed.
- Since ZIP export already calls the same `renderPageAsPng()` for every page, fixing the branding pipeline once in `boardExport.ts` will fix both:
  - single-page PNG export
  - multi-page ZIP export

5. Validation to do after implementation
- Test PNG export in light mode: logo + `edupath.uz` visible every time
- Test PNG export in dark mode: logo + `edupath.uz` visible every time
- Test ZIP export on a 2+ page board in light mode
- Test ZIP export on a 2+ page board in dark mode
- Verify the logo is the actual brand mark, not a filled rectangle, and that badge placement stays outside user drawings

Technical details
- File to update: `src/lib/boardExport.ts`
- Main change:
  - remove or stop using `getLogoVariant()`
  - draw the raw `HTMLImageElement` directly inside `drawBranding()`
- Keep:
  - `EXPORT_SCALE = 3`
  - footer-based branding space
  - shared rendering path for PNG + ZIP
- Expected result:
  - branding becomes stable and deterministic across themes and export types
  - no more white rectangle artifact from canvas compositing
