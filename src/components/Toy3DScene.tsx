"use client";

import React, { useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { ContactShadows, Float, OrbitControls } from "@react-three/drei";
import * as THREE from "three";
import type { ToyProduct } from "@/data/toys";

interface ToyMeshProps {
  variant: ToyProduct["toy3DVariant"];
  exploded: boolean;
}

function RocketModel({ exploded }: { exploded: boolean }) {
  const noseRef = useRef<THREE.Mesh>(null);
  const topStageRef = useRef<THREE.Mesh>(null);
  const midStageRef = useRef<THREE.Mesh>(null);
  const baseStageRef = useRef<THREE.Group>(null);

  useFrame((_, delta) => {
    const gap = exploded ? 0.55 : 0;
    if (noseRef.current) {
      noseRef.current.position.y = THREE.MathUtils.lerp(
        noseRef.current.position.y,
        1.15 + gap * 1.8,
        delta * 6
      );
    }
    if (topStageRef.current) {
      topStageRef.current.position.y = THREE.MathUtils.lerp(
        topStageRef.current.position.y,
        0.5 + gap * 1.0,
        delta * 6
      );
    }
    if (midStageRef.current) {
      midStageRef.current.position.y = THREE.MathUtils.lerp(
        midStageRef.current.position.y,
        -0.12 + gap * 0.25,
        delta * 6
      );
    }
    if (baseStageRef.current) {
      baseStageRef.current.position.y = THREE.MathUtils.lerp(
        baseStageRef.current.position.y,
        -0.78 - gap * 0.55,
        delta * 6
      );
    }
  });

  return (
    <group rotation={[0.12, 0.4, 0.08]}>
      {/* Beechwood Nose Cone */}
      <mesh ref={noseRef} position={[0, 1.15, 0]} castShadow>
        <coneGeometry args={[0.42, 0.72, 32]} />
        <meshStandardMaterial color="#DFBA8F" roughness={0.55} />
      </mesh>
      {/* Navy Upper Stage */}
      <mesh ref={topStageRef} position={[0, 0.5, 0]} castShadow>
        <cylinderGeometry args={[0.42, 0.48, 0.58, 32]} />
        <meshStandardMaterial color="#1F3250" roughness={0.45} />
      </mesh>
      {/* Mustard Cabin + Porthole */}
      <mesh ref={midStageRef} position={[0, -0.12, 0]} castShadow>
        <cylinderGeometry args={[0.48, 0.52, 0.62, 32]} />
        <meshStandardMaterial color="#E3A53B" roughness={0.48} />
        <mesh position={[0, 0, 0.48]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.16, 0.16, 0.08, 24]} />
          <meshStandardMaterial color="#FAF6EE" roughness={0.3} />
        </mesh>
        <mesh position={[0, 0, 0.51]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.11, 0.11, 0.08, 24]} />
          <meshStandardMaterial
            color="#6FB1E8"
            roughness={0.2}
            metalness={0.15}
          />
        </mesh>
      </mesh>
      {/* Terracotta Booster + Wooden Fins */}
      <group ref={baseStageRef} position={[0, -0.78, 0]}>
        <mesh castShadow>
          <cylinderGeometry args={[0.52, 0.44, 0.64, 32]} />
          <meshStandardMaterial color="#D96B43" roughness={0.48} />
        </mesh>
        {[0, (Math.PI * 2) / 3, (Math.PI * 4) / 3].map((angle, idx) => (
          <group key={idx} rotation={[0, angle, 0]}>
            <mesh position={[0.46, -0.18, 0]} rotation={[0, 0, -0.18]} castShadow>
              <boxGeometry args={[0.32, 0.58, 0.09]} />
              <meshStandardMaterial color="#D8AE7E" roughness={0.55} />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  );
}

function StackerModel({ exploded }: { exploded: boolean }) {
  const arches = [
    { radius: 1.05, tube: 0.16, color: "#8FB6C9" },
    { radius: 0.86, tube: 0.15, color: "#EADEC8" },
    { radius: 0.68, tube: 0.14, color: "#E3A53B" },
    { radius: 0.5, tube: 0.13, color: "#D96B43" },
    { radius: 0.33, tube: 0.12, color: "#5C8D73" },
  ];
  const refs = useRef<(THREE.Mesh | null)[]>([]);

  useFrame((_, delta) => {
    arches.forEach((_, i) => {
      const mesh = refs.current[i];
      if (!mesh) return;
      const targetZ = exploded ? (i - 2) * 0.42 : (i - 2) * 0.02;
      const targetY = exploded ? -0.35 + i * 0.18 : -0.38;
      mesh.position.z = THREE.MathUtils.lerp(mesh.position.z, targetZ, delta * 6);
      mesh.position.y = THREE.MathUtils.lerp(mesh.position.y, targetY, delta * 6);
    });
  });

  return (
    <group rotation={[0.1, 0.35, 0]}>
      {arches.map((arch, i) => (
        <mesh
          key={arch.color}
          ref={(el) => {
            refs.current[i] = el;
          }}
          position={[0, -0.38, (i - 2) * 0.02]}
          castShadow
        >
          <torusGeometry args={[arch.radius, arch.tube, 20, 48, Math.PI]} />
          <meshStandardMaterial color={arch.color} roughness={0.52} />
        </mesh>
      ))}
    </group>
  );
}

function OrbitModel({ exploded }: { exploded: boolean }) {
  const groupRef = useRef<THREE.Group>(null);
  const planets = [
    { dist: 0.72, size: 0.12, color: "#D96B43", speed: 1.1 },
    { dist: 1.05, size: 0.17, color: "#2E66B2", speed: 0.75 },
    { dist: 1.4, size: 0.2, color: "#5C8D73", speed: 0.52 },
  ];

  useFrame((state, delta) => {
    if (groupRef.current) {
      groupRef.current.rotation.y += delta * 0.35;
      const tilt = exploded ? 0.55 : 0.25;
      groupRef.current.rotation.x = THREE.MathUtils.lerp(
        groupRef.current.rotation.x,
        tilt,
        delta * 5
      );
      groupRef.current.children.forEach((child, idx) => {
        if (idx > 0 && idx <= planets.length) {
          const p = planets[idx - 1];
          const t = state.clock.elapsedTime * p.speed + idx * 1.4;
          const mult = exploded ? 1.25 : 1;
          child.position.set(
            Math.cos(t) * p.dist * mult,
            exploded ? (idx - 2) * 0.26 : 0,
            Math.sin(t) * p.dist * mult
          );
        }
      });
    }
  });

  return (
    <group ref={groupRef} rotation={[0.25, 0, 0.1]}>
      <mesh castShadow>
        <sphereGeometry args={[0.38, 32, 32]} />
        <meshStandardMaterial color="#F3A83B" roughness={0.4} />
      </mesh>
      {planets.map((p) => (
        <mesh key={p.color} position={[p.dist, 0, 0]} castShadow>
          <sphereGeometry args={[p.size, 24, 24]} />
          <meshStandardMaterial color={p.color} roughness={0.45} />
        </mesh>
      ))}
      {planets.map((p) => (
        <mesh key={`ring-${p.dist}`} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[p.dist, 0.014, 12, 64]} />
          <meshStandardMaterial color="#D8AE7E" roughness={0.6} />
        </mesh>
      ))}
    </group>
  );
}

function CubeModel({ exploded }: { exploded: boolean }) {
  const topGear = useRef<THREE.Mesh>(null);
  const sideTile = useRef<THREE.Mesh>(null);

  useFrame((_, delta) => {
    if (topGear.current) {
      topGear.current.rotation.y += delta * 0.8;
      topGear.current.position.y = THREE.MathUtils.lerp(
        topGear.current.position.y,
        exploded ? 0.95 : 0.65,
        delta * 6
      );
    }
    if (sideTile.current) {
      sideTile.current.position.x = THREE.MathUtils.lerp(
        sideTile.current.position.x,
        exploded ? 0.98 : 0.66,
        delta * 6
      );
    }
  });

  return (
    <group rotation={[0.22, 0.55, 0]}>
      <mesh castShadow>
        <boxGeometry args={[1.18, 1.18, 1.18]} />
        <meshStandardMaterial color="#DFBA8F" roughness={0.55} />
      </mesh>
      <mesh position={[0, 0, 0.62]} castShadow>
        <boxGeometry args={[0.82, 0.82, 0.08]} />
        <meshStandardMaterial color="#5C8D73" roughness={0.45} />
      </mesh>
      <mesh ref={sideTile} position={[0.66, 0, 0]} castShadow>
        <boxGeometry args={[0.1, 0.78, 0.78]} />
        <meshStandardMaterial color="#D96B43" roughness={0.45} />
      </mesh>
      <mesh ref={topGear} position={[0, 0.65, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <torusGeometry args={[0.34, 0.1, 16, 28]} />
        <meshStandardMaterial color="#F3A83B" roughness={0.42} />
      </mesh>
    </group>
  );
}

function BotModel({ exploded }: { exploded: boolean }) {
  const headRef = useRef<THREE.Group>(null);
  const tilesRef = useRef<THREE.Group>(null);

  useFrame((state, delta) => {
    if (headRef.current) {
      headRef.current.position.y = THREE.MathUtils.lerp(
        headRef.current.position.y,
        exploded ? 0.95 : 0.62,
        delta * 6
      );
      headRef.current.rotation.y = Math.sin(state.clock.elapsedTime * 1.4) * 0.22;
    }
    if (tilesRef.current) {
      tilesRef.current.position.y = THREE.MathUtils.lerp(
        tilesRef.current.position.y,
        exploded ? -1.02 : -0.78,
        delta * 6
      );
    }
  });

  return (
    <group rotation={[0.08, -0.35, 0]}>
      {/* Bot Head */}
      <group ref={headRef} position={[0, 0.62, 0]}>
        <mesh castShadow>
          <boxGeometry args={[0.92, 0.66, 0.74]} />
          <meshStandardMaterial color="#DFBA8F" roughness={0.5} />
        </mesh>
        {/* Screen Visor */}
        <mesh position={[0, 0, 0.38]}>
          <boxGeometry args={[0.72, 0.42, 0.05]} />
          <meshStandardMaterial color="#1C2536" roughness={0.3} />
        </mesh>
        {/* Friendly LED Eyes */}
        <mesh position={[-0.16, 0.02, 0.41]}>
          <sphereGeometry args={[0.075, 16, 16]} />
          <meshStandardMaterial
            color="#6EE7B7"
            emissive="#34D399"
            emissiveIntensity={1.2}
          />
        </mesh>
        <mesh position={[0.16, 0.02, 0.41]}>
          <sphereGeometry args={[0.075, 16, 16]} />
          <meshStandardMaterial
            color="#6EE7B7"
            emissive="#34D399"
            emissiveIntensity={1.2}
          />
        </mesh>
        {/* Antenna */}
        <mesh position={[0, 0.46, 0]}>
          <cylinderGeometry args={[0.03, 0.03, 0.28, 12]} />
          <meshStandardMaterial color="#2E66B2" />
        </mesh>
        <mesh position={[0, 0.64, 0]}>
          <sphereGeometry args={[0.09, 16, 16]} />
          <meshStandardMaterial color="#F3A83B" />
        </mesh>
      </group>

      {/* Bot Torso */}
      <mesh position={[0, -0.1, 0]} castShadow>
        <boxGeometry args={[1.05, 0.82, 0.8]} />
        <meshStandardMaterial color="#67AE9B" roughness={0.48} />
      </mesh>
      {/* Wooden Command Tiles Base */}
      <group ref={tilesRef} position={[0, -0.78, 0]}>
        {[-0.56, 0, 0.56].map((x, idx) => (
          <mesh key={idx} position={[x, 0, 0.3]} castShadow>
            <boxGeometry args={[0.42, 0.14, 0.42]} />
            <meshStandardMaterial
              color={idx === 0 ? "#D96B43" : idx === 1 ? "#F3A83B" : "#2E66B2"}
              roughness={0.5}
            />
          </mesh>
        ))}
      </group>
    </group>
  );
}

function ToyMesh({ variant, exploded }: ToyMeshProps) {
  switch (variant) {
    case "rocket":
      return <RocketModel exploded={exploded} />;
    case "stacker":
      return <StackerModel exploded={exploded} />;
    case "orbit":
      return <OrbitModel exploded={exploded} />;
    case "bot":
      return <BotModel exploded={exploded} />;
    case "cube":
    default:
      return <CubeModel exploded={exploded} />;
  }
}

export function Toy3DScene({
  variant,
  exploded = false,
  className = "h-full w-full",
}: {
  variant: ToyProduct["toy3DVariant"];
  exploded?: boolean;
  className?: string;
}) {
  return (
    <div className={className}>
      <Canvas
        shadows
        dpr={[1, 2]}
        camera={{ position: [0, 0.8, 4.3], fov: 38 }}
        gl={{ antialias: true, alpha: true }}
      >
        <ambientLight intensity={0.85} color="#FFF8EE" />
        <hemisphereLight args={["#FFFDF9", "#E6D7C3", 0.7]} />
        <directionalLight
          position={[4, 6, 4]}
          intensity={1.35}
          color="#FFF5E6"
          castShadow
        />
        <directionalLight
          position={[-4, 2, -3]}
          intensity={0.5}
          color="#D5E8FF"
        />

        <Float speed={2} rotationIntensity={0.28} floatIntensity={0.45}>
          <ToyMesh variant={variant} exploded={exploded} />
        </Float>

        <ContactShadows
          position={[0, -1.52, 0]}
          opacity={0.32}
          scale={5.5}
          blur={2.4}
          far={3.5}
          color="#1C2536"
        />

        <OrbitControls
          enableZoom={false}
          enablePan={false}
          autoRotate
          autoRotateSpeed={1.25}
          minPolarAngle={Math.PI / 4}
          maxPolarAngle={Math.PI / 1.7}
        />
      </Canvas>
    </div>
  );
}
