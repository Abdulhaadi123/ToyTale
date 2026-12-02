"use client";

import { useRef, type RefObject } from "react";
import { useFrame } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import * as THREE from "three";
import type { ToyVariant } from "@/data/toys";
import { StageCanvas } from "./StageCanvas";
import { TOY_COMPONENTS, TOY_FRAMING, type Progress } from "./toys3d";

const VARIANTS = Object.keys(TOY_COMPONENTS) as ToyVariant[];

/**
 * All six sketches live in the scene; only the active one is scaled up. Switching
 * spins the old one away and the new one in — a smooth 3D scene-to-scene transition.
 */
function Showpiece({ variant, explode }: { variant: ToyVariant; explode: Progress }) {
  const refs = useRef<Partial<Record<ToyVariant, THREE.Group | null>>>({});

  useFrame((_, dt) => {
    for (const v of VARIANTS) {
      const g = refs.current[v];
      if (!g) continue;
      const f = TOY_FRAMING[v];
      const target = v === variant ? f.scale : 0;
      const s = THREE.MathUtils.damp(g.scale.x, target, 6, dt);
      g.scale.setScalar(Math.max(s, 0.0001));
      g.visible = s > 0.012;
      const t = 1 - Math.min(1, s / f.scale);
      g.rotation.y = f.rotY + t * (v === variant ? 2.4 : -2.4);
      g.position.y = t * -0.6;
    }
  });

  return (
    <>
      {VARIANTS.map((v) => {
        const Toy = TOY_COMPONENTS[v];
        const f = TOY_FRAMING[v];
        return (
          <group
            key={v}
            ref={(el) => {
              refs.current[v] = el;
            }}
            position={[f.centerX * f.scale, f.y, 0]}
            rotation={[0, f.rotY, 0]}
            scale={v === variant ? f.scale : 0.0001}
            visible={v === variant}
          >
            <Toy explode={explode} />
          </group>
        );
      })}
    </>
  );
}

function Plinth({ accent }: { accent: string }) {
  return (
    <group>
      <mesh position={[0, -0.11, 0]} receiveShadow>
        <cylinderGeometry args={[2.55, 2.62, 0.2, 80]} />
        <meshStandardMaterial color="#f6ecd6" roughness={0.88} />
      </mesh>
      <mesh position={[0, 0.003, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[2.2, 2.27, 96]} />
        <meshBasicMaterial color={accent} transparent opacity={0.85} />
      </mesh>
    </group>
  );
}

export interface ToyViewerProps {
  active: boolean;
  variant: ToyVariant;
  explode: Progress;
  accent: string;
  /** allow drag-to-orbit (desktop). Off on touch so page scrolling keeps working. */
  interactive: boolean;
  eventSource?: RefObject<HTMLElement | null>;
  /** slower, calmer turntable */
  autoRotateSpeed?: number;
}

export default function ToyViewer({
  active,
  variant,
  explode,
  accent,
  interactive,
  eventSource,
  autoRotateSpeed = 1.1,
}: ToyViewerProps) {
  return (
    <StageCanvas
      active={active}
      eventSource={eventSource}
      camera={{ position: [0, 3.2, 10.4], fov: 32 }}
      contactShadow={{ y: 0.004, scale: 9, opacity: 0.5 }}
    >
      <Plinth accent={accent} />
      <Showpiece variant={variant} explode={explode} />
      <OrbitControls
        enabled={interactive}
        target={[0, 1.3, 0]}
        enableZoom={false}
        enablePan={false}
        enableDamping
        autoRotate
        autoRotateSpeed={autoRotateSpeed}
        minPolarAngle={Math.PI * 0.28}
        maxPolarAngle={Math.PI * 0.52}
      />
    </StageCanvas>
  );
}
