

# E-Whiteboard / Classroom Mode — Plan

## Problem
The current board is built for personal laptop/tablet use. On large e-screens (55"–86" interactive displays used in classrooms), the toolbar icons are tiny, touch targets are too small for finger/stylus use, and there's no teacher-friendly workflow (quick color switch, clean board, presentation tools).

## What We'll Build

### 1. Classroom Mode Toggle
Add a "Sinf rejimi" (Classroom Mode) button in the BoardViewPage top bar. When activated:
- Toolbar scales up 2x (larger icons, bigger touch targets)
- Pen size defaults increase (min 4px instead of 1px)
- Top bar gets larger buttons
- Focus mode auto-activates (hide navigation clutter)

### 2. Oversized Toolbar for Touch Screens
**File: `src/components/board/CanvasToolbar.tsx`**
- Accept a `classroomMode` prop
- When active: icon buttons become `h-14 w-14` (from `h-9 w-9`), icons `h-7 w-7` (from `h-4 w-4`)
- Color palette circles become `h-10 w-10` for easy finger tapping
- Pen size slider becomes taller with larger thumb
- Toolbar padding increases to `p-2`
- Move toolbar to left side vertically (common on e-screens) or keep bottom but make it wider

### 3. Quick Color Strip
**File: `src/components/board/CanvasToolbar.tsx`**
- In classroom mode, show a persistent horizontal color strip above the toolbar (no popover needed — teachers need instant color access)
- 8 large color circles always visible when pen tool is active
- Single tap switches color without opening any menu

### 4. Palm Rejection Enhancement
**File: `src/components/board/WindowManager.tsx`**
- Detect `pointerType === 'touch'` vs `'pen'` — in classroom mode, auto-enable palm rejection
- Ignore touch inputs when a stylus is nearby (use `isPrimary` flag)
- Only allow `pointerType === 'pen'` for drawing when pen mode is detected

### 5. Quick "Clear Board" Gesture
**File: `src/components/board/CanvasToolbar.tsx`**
- In classroom mode, add a prominent "Tozalash" (Clear) button in the toolbar — large, red, unmissable
- Confirmation via single long-press (not a dialog popup — dialogs are awkward on e-screens)

### 6. Larger Pen Cursor
**File: `src/components/board/WindowManager.tsx`**
- In classroom mode, scale the pen cursor circle to match the actual stroke width at current zoom, with a minimum visible size of 8px

### 7. BoardViewPage Classroom UI
**File: `src/pages/learning/BoardViewPage.tsx`**
- Add classroom mode state, pass to WindowManager
- In classroom mode: hide the back arrow and rename input (teachers don't need these mid-lesson)
- Show only: Clear, Undo, Redo, Color, Pen size — as large floating buttons

### 8. Board Store — Classroom Defaults
**File: `src/stores/boardStore.ts`**
- Add `classroomMode: boolean` to persisted state
- When classroom mode, `addWidget` places widgets larger by default (1.5x)

## Technical Details

- All changes are CSS-driven via a `classroomMode` prop threading from BoardViewPage → WindowManager → CanvasToolbar
- No new dependencies needed
- Palm rejection uses existing `PointerEvent.pointerType` API — no polyfills
- Persisted in zustand store so classroom devices remember the setting

## Files Changed
1. `src/stores/boardStore.ts` — add `classroomMode` state + toggle
2. `src/pages/learning/BoardViewPage.tsx` — classroom mode toggle button, pass prop
3. `src/components/board/WindowManager.tsx` — accept classroomMode, palm rejection, larger cursors
4. `src/components/board/CanvasToolbar.tsx` — scaled-up UI, quick color strip, clear button

