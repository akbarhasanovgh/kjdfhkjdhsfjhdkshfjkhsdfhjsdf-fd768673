import { useEffect, useRef } from "react";

export function NebulaBackground() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rafRef = useRef<number>(0);
  const timeRef = useRef(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let w = 0, h = 0;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio, 2);
      w = canvas.offsetWidth;
      h = canvas.offsetHeight;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener("resize", resize);

    // Nebula color palette inspired by 2001 stargate sequence
    const nebulaLayers = [
      { hue: 220, sat: 80, light: 15, speed: 0.0003, scale: 1.2, opacity: 0.7 },   // deep blue
      { hue: 280, sat: 70, light: 20, speed: 0.0005, scale: 0.9, opacity: 0.5 },   // purple
      { hue: 340, sat: 60, light: 25, speed: 0.0004, scale: 1.5, opacity: 0.4 },   // magenta
      { hue: 30,  sat: 90, light: 30, speed: 0.0006, scale: 0.7, opacity: 0.3 },   // orange glow
      { hue: 180, sat: 50, light: 20, speed: 0.0007, scale: 1.1, opacity: 0.25 },  // teal
    ];

    // Simplex-like noise using sine combinations
    const fbm = (x: number, y: number, t: number, octaves = 4) => {
      let val = 0, amp = 1, freq = 1, max = 0;
      for (let i = 0; i < octaves; i++) {
        val += amp * (
          Math.sin(x * freq * 0.01 + t * 1.3 + i * 1.7) *
          Math.cos(y * freq * 0.01 - t * 0.9 + i * 2.3) *
          Math.sin((x + y) * freq * 0.007 + t * 0.5 + i * 0.8)
        );
        max += amp;
        amp *= 0.5;
        freq *= 2.1;
      }
      return (val / max + 1) * 0.5;
    };

    // Warp field for that psychedelic tunnel feel
    const warp = (x: number, y: number, t: number) => {
      const cx = w / 2, cy = h / 2;
      const dx = x - cx, dy = y - cy;
      const dist = Math.sqrt(dx * dx + dy * dy);
      const maxDist = Math.sqrt(cx * cx + cy * cy);
      const norm = dist / maxDist;
      
      const angle = Math.atan2(dy, dx) + t * 0.2 + norm * 2;
      const warpX = x + Math.sin(angle) * 30 * norm;
      const warpY = y + Math.cos(angle) * 30 * norm;
      return { x: warpX, y: warpY, dist: norm };
    };

    const step = 6; // pixel step for performance

    const draw = (timestamp: number) => {
      const t = timestamp * 0.001;
      timeRef.current = t;

      // Dark space background
      ctx.fillStyle = "hsl(240, 20%, 3%)";
      ctx.fillRect(0, 0, w, h);

      // Draw nebula layers
      const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const dpr = canvas.width / w;

      for (let py = 0; py < h; py += step) {
        for (let px = 0; px < w; px += step) {
          const warped = warp(px, py, t);
          
          let r = 8, g = 5, b = 15; // base dark color

          for (const layer of nebulaLayers) {
            const nx = warped.x * layer.scale;
            const ny = warped.y * layer.scale;
            const noise = fbm(nx, ny, t * layer.speed * 1000, 4);
            
            // Create nebula density with threshold
            const density = Math.pow(Math.max(0, noise - 0.3) / 0.7, 1.5) * layer.opacity;
            
            // Radial fade - brighter toward center
            const radialFade = 1 - warped.dist * 0.6;
            const finalDensity = density * Math.max(0, radialFade);

            if (finalDensity > 0.01) {
              // Convert HSL to approximate RGB contribution
              const hRad = layer.hue * Math.PI / 180;
              const lr = (Math.cos(hRad) * 0.5 + 0.5) * layer.light * 2.5;
              const lg = (Math.cos(hRad - 2.094) * 0.5 + 0.5) * layer.light * 2.5;
              const lb = (Math.cos(hRad + 2.094) * 0.5 + 0.5) * layer.light * 2.5;

              r += lr * finalDensity * (layer.sat / 100);
              g += lg * finalDensity * (layer.sat / 100);
              b += lb * finalDensity * (layer.sat / 100);
            }
          }

          // Add subtle stars
          const starNoise = Math.sin(px * 127.1 + py * 311.7) * 43758.5453;
          const starVal = starNoise - Math.floor(starNoise);
          if (starVal > 0.998) {
            const twinkle = (Math.sin(t * 3 + starVal * 100) + 1) * 0.5;
            const brightness = 150 + twinkle * 105;
            r = Math.min(255, r + brightness);
            g = Math.min(255, g + brightness);
            b = Math.min(255, b + brightness * 0.9);
          }

          r = Math.min(255, Math.max(0, r));
          g = Math.min(255, Math.max(0, g));
          b = Math.min(255, Math.max(0, b));

          // Fill the step x step block
          for (let sy = 0; sy < step * dpr && (py * dpr + sy) < canvas.height; sy++) {
            for (let sx = 0; sx < step * dpr && (px * dpr + sx) < canvas.width; sx++) {
              const idx = ((py * dpr + sy) * canvas.width + (px * dpr + sx)) * 4;
              imageData.data[idx] = r;
              imageData.data[idx + 1] = g;
              imageData.data[idx + 2] = b;
              imageData.data[idx + 3] = 255;
            }
          }
        }
      }

      ctx.putImageData(imageData, 0, 0);

      // Overlay radial glow from center
      const gradient = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w * 0.6);
      gradient.addColorStop(0, "rgba(180, 120, 255, 0.08)");
      gradient.addColorStop(0.3, "rgba(100, 50, 200, 0.05)");
      gradient.addColorStop(0.6, "rgba(30, 10, 80, 0.03)");
      gradient.addColorStop(1, "transparent");
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, w, h);

      rafRef.current = requestAnimationFrame(draw);
    };

    rafRef.current = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(rafRef.current);
      window.removeEventListener("resize", resize);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="absolute inset-0 w-full h-full"
      style={{ zIndex: 0 }}
    />
  );
}
