import { useEffect, useState, memo } from "react";

/**
 * Self-contained per-second timer.
 *
 * Why this exists: a `setInterval(..., 1000)` that calls `setState` in a
 * large parent component re-renders the entire question UI (math renderer,
 * passage, options, sidebar) every second — wasted work that compounds at
 * scale. Isolating the tick into this leaf-level component means only the
 * formatted "MM:SS" text node re-renders.
 */
function QuestionTimerImpl({ startTime }: { startTime: number }) {
  const [elapsed, setElapsed] = useState(() =>
    Math.max(0, Math.floor((Date.now() - startTime) / 1000))
  );

  useEffect(() => {
    setElapsed(Math.max(0, Math.floor((Date.now() - startTime) / 1000)));
    const id = window.setInterval(() => {
      setElapsed(Math.max(0, Math.floor((Date.now() - startTime) / 1000)));
    }, 1000);
    return () => window.clearInterval(id);
  }, [startTime]);

  const m = Math.floor(elapsed / 60);
  const s = elapsed % 60;
  return (
    <>
      {m.toString().padStart(2, "0")}:{s.toString().padStart(2, "0")}
    </>
  );
}

export const QuestionTimer = memo(QuestionTimerImpl);
