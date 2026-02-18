import { useRef, useMemo, useCallback, useState, useEffect } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { cn } from "@/lib/utils";

/* ─── Detect WebGL support & mobile ─── */
function supportsWebGL(): boolean {
  try {
    const canvas = document.createElement("canvas");
    return !!(canvas.getContext("webgl2") || canvas.getContext("webgl"));
  } catch {
    return false;
  }
}

function useIsMobileDevice() {
  const [isMobile, setIsMobile] = useState(false);
  useEffect(() => {
    const mql = window.matchMedia("(max-width: 768px)");
    setIsMobile(mql.matches);
    const handler = (e: MediaQueryListEvent) => setIsMobile(e.matches);
    mql.addEventListener("change", handler);
    return () => mql.removeEventListener("change", handler);
  }, []);
  return isMobile;
}

/* ─── Nodes ─── */
function Nodes({ count, mouse }: { count: number; mouse: React.MutableRefObject<{ x: number; y: number }> }) {
  const mesh = useRef<THREE.Points>(null);
  const lines = useRef<THREE.LineSegments>(null);
  const frameSkip = useRef(0);

  const particles = useMemo(() => {
    const positions = new Float32Array(count * 3);
    const velocities = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 8;
      positions[i * 3 + 1] = (Math.random() - 0.5) * 6;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 4;
      velocities[i * 3] = (Math.random() - 0.5) * 0.003;
      velocities[i * 3 + 1] = (Math.random() - 0.5) * 0.003;
      velocities[i * 3 + 2] = (Math.random() - 0.5) * 0.002;
    }
    return { positions, velocities };
  }, [count]);

  useFrame((state) => {
    if (!mesh.current || !lines.current) return;

    // Skip every other frame on low particle counts (mobile optimization)
    if (count < 30) {
      frameSkip.current++;
      if (frameSkip.current % 2 !== 0) return;
    }

    const positions = mesh.current.geometry.attributes.position.array as Float32Array;
    const time = state.clock.elapsedTime;

    for (let i = 0; i < count; i++) {
      positions[i * 3] += particles.velocities[i * 3] + Math.sin(time * 0.3 + i) * 0.001;
      positions[i * 3 + 1] += particles.velocities[i * 3 + 1] + Math.cos(time * 0.2 + i) * 0.001;
      positions[i * 3 + 2] += particles.velocities[i * 3 + 2];

      for (let j = 0; j < 3; j++) {
        const limit = j === 2 ? 2 : j === 1 ? 3 : 4;
        if (Math.abs(positions[i * 3 + j]) > limit) {
          particles.velocities[i * 3 + j] *= -1;
        }
      }
    }
    mesh.current.geometry.attributes.position.needsUpdate = true;

    mesh.current.rotation.y = mouse.current.x * 0.15;
    mesh.current.rotation.x = mouse.current.y * 0.1;

    // Build connections — fewer checks on mobile
    const linePositions: number[] = [];
    const threshold = count < 30 ? 2.2 : 1.8;
    for (let i = 0; i < count; i++) {
      for (let j = i + 1; j < count; j++) {
        const dx = positions[i * 3] - positions[j * 3];
        const dy = positions[i * 3 + 1] - positions[j * 3 + 1];
        const dz = positions[i * 3 + 2] - positions[j * 3 + 2];
        const dist = Math.sqrt(dx * dx + dy * dy + dz * dz);
        if (dist < threshold) {
          linePositions.push(
            positions[i * 3], positions[i * 3 + 1], positions[i * 3 + 2],
            positions[j * 3], positions[j * 3 + 1], positions[j * 3 + 2]
          );
        }
      }
    }
    const lineGeo = lines.current.geometry;
    lineGeo.setAttribute("position", new THREE.Float32BufferAttribute(linePositions, 3));
    lineGeo.computeBoundingSphere();

    lines.current.rotation.y = mouse.current.x * 0.15;
    lines.current.rotation.x = mouse.current.y * 0.1;
  });

  return (
    <>
      <points ref={mesh}>
        <bufferGeometry>
          <bufferAttribute
            attach="attributes-position"
            count={count}
            array={particles.positions}
            itemSize={3}
          />
        </bufferGeometry>
        <pointsMaterial size={0.04} color="#3b82f6" transparent opacity={0.6} sizeAttenuation />
      </points>
      <lineSegments ref={lines}>
        <bufferGeometry />
        <lineBasicMaterial color="#3b82f6" transparent opacity={0.08} />
      </lineSegments>
    </>
  );
}

/* ─── CSS Fallback for no-WebGL ─── */
function CSSFallback({ className }: { className?: string }) {
  return (
    <div className={cn("relative overflow-hidden", className)}>
      {/* Animated gradient orbs as fallback */}
      <div className="absolute top-1/4 right-1/4 w-[400px] h-[400px] rounded-full bg-accent/5 blur-[120px] animate-float" />
      <div className="absolute bottom-1/3 left-1/4 w-[300px] h-[300px] rounded-full bg-accent/3 blur-[100px] animate-float" style={{ animationDelay: "-3s" }} />
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[200px] h-[200px] rounded-full bg-accent/4 blur-[80px] animate-pulse-subtle" />
      {/* Dot grid pattern */}
      <div className="absolute inset-0 bg-dots opacity-40" />
    </div>
  );
}

/* ─── Exported component ─── */
export function NeuralNetworkBg({ className }: { className?: string }) {
  const mouse = useRef({ x: 0, y: 0 });
  const isMobile = useIsMobileDevice();
  const [hasWebGL, setHasWebGL] = useState(true);

  useEffect(() => {
    setHasWebGL(supportsWebGL());
  }, []);

  const handleMouseMove = useCallback((e: React.MouseEvent) => {
    mouse.current.x = (e.clientX / window.innerWidth - 0.5) * 2;
    mouse.current.y = (e.clientY / window.innerHeight - 0.5) * 2;
  }, []);

  if (!hasWebGL) {
    return <CSSFallback className={className} />;
  }

  // Mobile: 20 particles, desktop: 50
  const particleCount = isMobile ? 20 : 50;

  return (
    <div className={className} onMouseMove={!isMobile ? handleMouseMove : undefined}>
      <Canvas
        camera={{ position: [0, 0, 5], fov: 50 }}
        dpr={isMobile ? [1, 1] : [1, 1.5]}
        gl={{
          alpha: true,
          antialias: !isMobile,
          powerPreference: isMobile ? "low-power" : "high-performance",
        }}
        style={{ background: "transparent" }}
        frameloop={isMobile ? "demand" : "always"}
      >
        <ambientLight intensity={0.5} />
        <Nodes count={particleCount} mouse={mouse} />
      </Canvas>
    </div>
  );
}
