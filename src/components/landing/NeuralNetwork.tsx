import { useRef, useMemo, useCallback } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";

function Nodes({ count = 60, mouse }: { count?: number; mouse: React.MutableRefObject<{ x: number; y: number }> }) {
  const mesh = useRef<THREE.Points>(null);
  const lines = useRef<THREE.LineSegments>(null);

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
    const positions = mesh.current.geometry.attributes.position.array as Float32Array;
    const time = state.clock.elapsedTime;

    // Update positions
    for (let i = 0; i < count; i++) {
      positions[i * 3] += particles.velocities[i * 3] + Math.sin(time * 0.3 + i) * 0.001;
      positions[i * 3 + 1] += particles.velocities[i * 3 + 1] + Math.cos(time * 0.2 + i) * 0.001;
      positions[i * 3 + 2] += particles.velocities[i * 3 + 2];

      // Bounds
      for (let j = 0; j < 3; j++) {
        const limit = j === 2 ? 2 : j === 1 ? 3 : 4;
        if (Math.abs(positions[i * 3 + j]) > limit) {
          particles.velocities[i * 3 + j] *= -1;
        }
      }
    }
    mesh.current.geometry.attributes.position.needsUpdate = true;

    // Mouse influence
    mesh.current.rotation.y = mouse.current.x * 0.15;
    mesh.current.rotation.x = mouse.current.y * 0.1;

    // Build connections
    const linePositions: number[] = [];
    const threshold = 1.8;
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
        <pointsMaterial
          size={0.04}
          color="#3b82f6"
          transparent
          opacity={0.6}
          sizeAttenuation
        />
      </points>
      <lineSegments ref={lines}>
        <bufferGeometry />
        <lineBasicMaterial color="#3b82f6" transparent opacity={0.08} />
      </lineSegments>
    </>
  );
}

function Scene() {
  const mouse = useRef({ x: 0, y: 0 });
  const { size } = useThree();

  return (
    <>
      <ambientLight intensity={0.5} />
      <Nodes count={50} mouse={mouse} />
    </>
  );
}

export function NeuralNetworkBg({ className }: { className?: string }) {
  const mouse = useRef({ x: 0, y: 0 });

  const handleMouseMove = useCallback((e: React.MouseEvent) => {
    mouse.current.x = (e.clientX / window.innerWidth - 0.5) * 2;
    mouse.current.y = (e.clientY / window.innerHeight - 0.5) * 2;
  }, []);

  return (
    <div className={className} onMouseMove={handleMouseMove}>
      <Canvas
        camera={{ position: [0, 0, 5], fov: 50 }}
        dpr={[1, 1.5]}
        gl={{ alpha: true, antialias: true, powerPreference: "high-performance" }}
        style={{ background: "transparent" }}
      >
        <SceneWithMouse mouse={mouse} />
      </Canvas>
    </div>
  );
}

function SceneWithMouse({ mouse }: { mouse: React.MutableRefObject<{ x: number; y: number }> }) {
  return (
    <>
      <ambientLight intensity={0.5} />
      <Nodes count={50} mouse={mouse} />
    </>
  );
}
