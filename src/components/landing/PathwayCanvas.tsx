import { useRef, useEffect, useState } from "react";
import { cn } from "@/lib/utils";

export function PathwayCanvas({ className, progress = 0 }: { className?: string; progress?: number }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const progressRef = useRef(progress);
  progressRef.current = progress;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio, 2);
      canvas.width = canvas.offsetWidth * dpr;
      canvas.height = canvas.offsetHeight * dpr;
      ctx.scale(dpr, dpr);
    };
    resize();
    window.addEventListener("resize", resize);

    const animate = (time: number) => {
      animRef.current = requestAnimationFrame(animate);
      const w = canvas.offsetWidth;
      const h = canvas.offsetHeight;
      ctx.clearRect(0, 0, w, h);

      const p = progressRef.current;
      const lineCount = 6;
      const t = time * 0.0003;

      for (let i = 0; i < lineCount; i++) {
        ctx.beginPath();
        const yBase = (h / (lineCount + 1)) * (i + 1);
        ctx.moveTo(0, yBase);

        for (let x = 0; x <= w; x += 4) {
          const y = yBase + Math.sin(x * 0.008 + t + i * 1.2) * 20 * (0.3 + p * 0.7);
          ctx.lineTo(x, y);
        }

        const alpha = 0.03 + p * 0.06;
        ctx.strokeStyle = `rgba(59, 130, 246, ${alpha})`;
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }

      // Convergence point
      if (p > 0.3) {
        const cx = w / 2;
        const cy = h / 2;
        const radius = 40 + p * 30;
        const gradient = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius);
        gradient.addColorStop(0, `rgba(59, 130, 246, ${p * 0.15})`);
        gradient.addColorStop(1, "rgba(59, 130, 246, 0)");
        ctx.fillStyle = gradient;
        ctx.beginPath();
        ctx.arc(cx, cy, radius, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    animRef.current = requestAnimationFrame(animate);
    return () => {
      cancelAnimationFrame(animRef.current);
      window.removeEventListener("resize", resize);
    };
  }, []);

  return (
    <div className={cn("relative", className)}>
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full" />
    </div>
  );
}
