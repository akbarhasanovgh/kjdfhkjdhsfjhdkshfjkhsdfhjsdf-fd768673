import { useRef, useMemo } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import * as THREE from "three";

function PathLines({ mouse, progress = 0 }: { mouse: React.MutableRefObject<{ x: number; y: number }>; progress: number }) {
  const group = useRef<THREE.Group>(null);

  const curves = useMemo(() => {
    const paths: THREE.CatmullRomCurve3[] = [];
    for (let i = 0; i < 8; i++) {
      const points: THREE.Vector3[] = [];
      const yOffset = (i - 4) * 0.6;
      for (let j = 0; j < 6; j++) {
        points.push(new THREE.Vector3(
          -4 + j * 1.6,
          yOffset + Math.sin(j * 0.8 + i) * 0.4,
          (Math.random() - 0.5) * 1
        ));
      }
      paths.push(new THREE.CatmullRomCurve3(points));
    }
    return paths;
  }, []);

  useFrame((state) => {
    if (!group.current) return;
    group.current.rotation.y = mouse.current.x * 0.08;
    group.current.rotation.x = mouse.current.y * 0.05;
    group.current.children.forEach((child, i) => {
      if (child instanceof THREE.Line) {
        (child.material as THREE.LineBasicMaterial).opacity = 0.05 + progress * 0.12;
      }
    });
  });

  return (
    <group ref={group}>
      {curves.map((curve, i) => {
        const points = curve.getPoints(50);
        const geometry = new THREE.BufferGeometry().setFromPoints(points);
        return (
          <line key={i}>
            <bufferGeometry attach="geometry" {...geometry} />
            <lineBasicMaterial attach="material" color="#3b82f6" transparent opacity={0.06} />
          </line>
        );
      })}
    </group>
  );
}

export function PathwayCanvas({ className, progress = 0 }: { className?: string; progress?: number }) {
  const mouse = useRef({ x: 0, y: 0 });

  return (
    <div
      className={className}
      onMouseMove={(e) => {
        mouse.current.x = (e.clientX / window.innerWidth - 0.5) * 2;
        mouse.current.y = (e.clientY / window.innerHeight - 0.5) * 2;
      }}
    >
      <Canvas
        camera={{ position: [0, 0, 5], fov: 45 }}
        dpr={[1, 1.5]}
        gl={{ alpha: true, antialias: true }}
        style={{ background: "transparent" }}
      >
        <ambientLight intensity={0.3} />
        <PathLines mouse={mouse} progress={progress} />
      </Canvas>
    </div>
  );
}
