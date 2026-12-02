"use client";

import { useMemo, useRef, useState, type RefObject } from "react";
import { useFrame } from "@react-three/fiber";
import { Html, OrbitControls } from "@react-three/drei";
import * as THREE from "three";
import { TOY_CATALOG } from "@/data/toys";
import { StageCanvas } from "./StageCanvas";
import { getMats } from "./materials";
import { BotToy, CircuitToy, CubeToy, OrbitToy, RainbowToy, RocketToy } from "./toys3d";

interface Placement {
  id: string;
  Toy: React.ComponentType;
  position: [number, number, number];
  rotation: [number, number, number];
  scale: number;
  labelY: number;
}

const PLACEMENTS: Placement[] = [
  { id: "rainbow-stacker", Toy: RainbowToy, position: [-2.3, 2.69, -4.5], rotation: [0, 0.35, 0], scale: 0.42, labelY: 1.5 },
  { id: "sensory-cube", Toy: CubeToy, position: [0, 2.69, -4.5], rotation: [0, -0.5, 0], scale: 0.34, labelY: 1.2 },
  { id: "solar-puzzle", Toy: OrbitToy, position: [2.3, 2.69, -4.5], rotation: [0.28, 0.3, 0], scale: 0.3, labelY: 1.2 },
  { id: "wooden-rocket", Toy: RocketToy, position: [4.2, 0.02, -1.4], rotation: [0, -0.5, 0], scale: 0.62, labelY: 2.9 },
  { id: "circuit-lab", Toy: CircuitToy, position: [-4.1, 0.02, 0.6], rotation: [0, 0.55, 0], scale: 0.5, labelY: 1.7 },
];

function Interactive({
  id,
  hover,
  setHover,
  onSelect,
  children,
  position,
  rotation,
  scale,
  labelY,
}: Omit<Placement, "Toy"> & {
  hover: string | null;
  setHover: (id: string | null) => void;
  onSelect: (id: string) => void;
  children: React.ReactNode;
}) {
  const ref = useRef<THREE.Group>(null);
  const toy = TOY_CATALOG.find((t) => t.id === id);
  const isHover = hover === id;

  useFrame((_, dt) => {
    const g = ref.current;
    if (!g) return;
    const s = THREE.MathUtils.damp(g.scale.x, scale * (isHover ? 1.1 : 1), 8, dt);
    g.scale.setScalar(s);
  });

  return (
    <group
      ref={ref}
      position={position}
      rotation={rotation}
      scale={scale}
      onPointerOver={(e) => {
        e.stopPropagation();
        setHover(id);
        document.body.style.cursor = "pointer";
      }}
      onPointerOut={() => {
        setHover(null);
        document.body.style.cursor = "";
      }}
      onClick={(e) => {
        e.stopPropagation();
        onSelect(id);
      }}
    >
      {children}
      {isHover && toy && (
        <Html position={[0, labelY / scale, 0]} center zIndexRange={[20, 0]} style={{ pointerEvents: "none" }}>
          <div className="whitespace-nowrap rounded-full bg-ink px-4 py-2 font-display text-sm font-bold text-bone shadow-lift">
            {toy.character.name} · <span className="text-mustard">meet {toy.character.name} →</span>
          </div>
        </Html>
      )}
    </group>
  );
}

/** Rollo drives slow laps around the rug. */
function WanderingBot({
  hover,
  setHover,
  onSelect,
}: {
  hover: string | null;
  setHover: (id: string | null) => void;
  onSelect: (id: string) => void;
}) {
  const ref = useRef<THREE.Group>(null);
  useFrame((state) => {
    const g = ref.current;
    if (!g) return;
    const t = state.clock.elapsedTime * 0.35;
    const r = 2.1;
    g.position.set(Math.cos(t) * r, 0.04, Math.sin(t) * r + 0.6);
    g.rotation.y = -t + Math.PI;
  });
  return (
    <group ref={ref}>
      <Interactive id="coding-bot" hover={hover} setHover={setHover} onSelect={onSelect} position={[0, 0, 0]} rotation={[0, 0, 0]} scale={0.5} labelY={1.9}>
        <BotToy />
      </Interactive>
    </group>
  );
}

function Room() {
  const mats = getMats();
  const floorMat = useMemo(() => {
    const m = mats.woodPale.clone();
    const tex = (mats.woodPale.map as THREE.Texture).clone();
    tex.repeat.set(5, 5);
    tex.needsUpdate = true;
    m.map = tex;
    m.color = new THREE.Color("#f0d8b0");
    return m;
  }, [mats]);

  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow material={floorMat}>
        <planeGeometry args={[40, 30]} />
      </mesh>
      {/* back wall + skirting */}
      <mesh position={[0, 5, -6.2]} receiveShadow>
        <planeGeometry args={[40, 10]} />
        <meshStandardMaterial color="#f3e7cf" roughness={0.95} />
      </mesh>
      <mesh position={[0, 0.25, -6.15]}>
        <boxGeometry args={[40, 0.5, 0.1]} />
        <meshStandardMaterial color="#fbf7ee" roughness={0.8} />
      </mesh>
      {/* window */}
      <group position={[-6.2, 4.6, -6.1]}>
        <mesh>
          <planeGeometry args={[3.6, 3.4]} />
          <meshBasicMaterial color="#cfe6f3" />
        </mesh>
        {[[0, 1.8, 3.8, 0.18], [0, -1.8, 3.8, 0.18], [-1.9, 0, 0.18, 3.8], [1.9, 0, 0.18, 3.8], [0, 0, 0.1, 3.4], [0, 0, 3.6, 0.1]].map(([x, y, w, h], i) => (
          <mesh key={i} position={[x, y, 0.05]}>
            <boxGeometry args={[w, h, 0.12]} />
            <meshStandardMaterial color="#fbf7ee" roughness={0.7} />
          </mesh>
        ))}
      </group>
      {/* rug */}
      <mesh position={[0, 0.03, 0.6]} receiveShadow castShadow material={mats.sage}>
        <cylinderGeometry args={[4.1, 4.1, 0.06, 80]} />
      </mesh>
      {[
        [3.55, 3.7, "#e3a53b"],
        [3.05, 3.14, "#c8553d"],
        [2.55, 2.6, "#fbf7ee"],
      ].map(([a, b, c]) => (
        <mesh key={String(a)} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.064, 0.6]}>
          <ringGeometry args={[a as number, b as number, 96]} />
          <meshStandardMaterial color={c as string} roughness={0.9} />
        </mesh>
      ))}
      {/* shelf */}
      <mesh position={[0, 2.55, -4.8]} castShadow receiveShadow material={mats.wood}>
        <boxGeometry args={[6.6, 0.18, 1.3]} />
      </mesh>
      {[-2.9, 2.9].map((x) => (
        <mesh key={x} position={[x, 1.7, -5.3]} castShadow material={mats.wood}>
          <boxGeometry args={[0.16, 1.7, 0.5]} />
        </mesh>
      ))}
    </group>
  );
}

export interface DioramaProps {
  active: boolean;
  interactive: boolean;
  onSelect: (toyId: string) => void;
  eventSource?: RefObject<HTMLElement | null>;
}

export default function Diorama({ active, interactive, onSelect, eventSource }: DioramaProps) {
  const [hover, setHover] = useState<string | null>(null);

  return (
    <StageCanvas
      active={active}
      eventSource={eventSource}
      camera={{ position: [7.5, 5.6, 10.5], fov: 33 }}
      contactShadow={false}
    >
      <Room />
      {PLACEMENTS.map(({ id, Toy, ...rest }) => (
        <Interactive key={id} id={id} hover={hover} setHover={setHover} onSelect={onSelect} {...rest}>
          <Toy />
        </Interactive>
      ))}
      <WanderingBot hover={hover} setHover={setHover} onSelect={onSelect} />
      <OrbitControls
        enabled={interactive}
        target={[0, 1.7, -1]}
        enableZoom={false}
        enablePan={false}
        enableDamping
        autoRotate={false}
        minAzimuthAngle={-0.55}
        maxAzimuthAngle={1.0}
        minPolarAngle={Math.PI * 0.26}
        maxPolarAngle={Math.PI * 0.47}
      />
    </StageCanvas>
  );
}
