

# Dark Mode Implementation Plan — Grok-inspired

## Overview
Add a full site-wide dark mode with a Grok AI-inspired aesthetic: deep dark backgrounds, subtle contrast, glowing orange accents, and smooth transitions. Users can toggle between light and dark modes, with preference persisted in localStorage.

## Design Direction (Grok-inspired)
- **Background**: Very dark near-black (`#0d0d0d` / `hsl(0 0% 5%)`) — not blue-tinted
- **Cards/Surfaces**: Slightly lighter dark (`hsl(0 0% 8%)`, `hsl(0 0% 11%)`)
- **Text**: Off-white (`hsl(0 0% 93%)`) — softer than pure white
- **Borders**: Subtle dark borders (`hsl(0 0% 16%)`) — minimal, not harsh
- **Accent**: Keep EduPath orange (`hsl(25 95% 53%)`) as the primary accent — glows in dark mode
- **Muted text**: Medium gray (`hsl(0 0% 45%)`)

## Technical Plan

### 1. Add dark mode CSS variables in `src/index.css`
Add a `.dark` class variant under `:root` with all CSS custom properties remapped to dark values. This replaces the existing `board-dark` theme with a unified dark mode. The board page will use the same global dark mode.

### 2. Update `src/hooks/useTheme.tsx`
- Expand from light-only to `"light" | "dark"` toggle
- Add `toggleTheme()` function
- Persist preference in `localStorage`
- Apply/remove `.dark` class on `document.documentElement`
- Respect `prefers-color-scheme` as default when no saved preference

### 3. Add theme toggle button to `src/components/Header.tsx`
- Sun/Moon icon toggle button in the header nav area
- Smooth icon transition on toggle

### 4. Update `tailwind.config.ts`
- `darkMode` is already set to `["class"]` — no change needed

### 5. Fix hardcoded colors across components
- Scan for hardcoded `bg-white`, `bg-black`, `text-white`, `text-black` etc. that won't respond to dark mode
- Replace with semantic tokens (`bg-background`, `bg-card`, `text-foreground`, etc.)
- Key components to audit: Header, Footer, MobileBottomNav, Landing page, Profile, Dashboard, Admin layout, Board pages

### 6. Update `board-dark` references
- The board already has a dark theme via `html.board-dark`. Unify this with the global dark mode so it uses the same `.dark` class instead of a separate mechanism.

### 7. Handle logo inversion
- The header already has `dark:invert` on the logo — this will work automatically with the `.dark` class

## Files to Modify
- `src/index.css` — Add `.dark` CSS variables block
- `src/hooks/useTheme.tsx` — Full rewrite for toggle + persistence
- `src/components/Header.tsx` — Add toggle button
- `src/components/Footer.tsx` — Audit hardcoded colors
- `src/components/MobileBottomNav.tsx` — Audit colors
- `src/components/landing/InteractiveHeroBackground.tsx` — Audit
- `src/pages/Index.tsx` — Audit landing page colors
- `src/pages/learning/BoardViewPage.tsx` — Unify with global dark mode
- Various component files — Replace hardcoded color classes with semantic tokens

