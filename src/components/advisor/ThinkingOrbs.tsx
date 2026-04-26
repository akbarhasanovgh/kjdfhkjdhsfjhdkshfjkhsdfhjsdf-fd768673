/**
 * Magical orb backdrop shown while the AI is "thinking".
 *
 * Three soft, blurred, drifting orbs in the brand palette plus a faint
 * sparkle layer. Pointer-events disabled so it never blocks the chat.
 * Pure CSS — no JS animation loop, GPU-accelerated transforms only.
 */
export function ThinkingOrbs() {
  return (
    <div
      aria-hidden
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
    >
      <div className="orb orb-1" />
      <div className="orb orb-2" />
      <div className="orb orb-3" />
      <div className="orb-sparkles" />
    </div>
  );
}
