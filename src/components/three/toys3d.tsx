"use client";

import { useMemo, useRef, type ComponentType, type MutableRefObject } from "react";
import { useFrame } from "@react-three/fiber";
import { RoundedBox } from "@react-three/drei";
import * as THREE from "three";
import type { ToyVariant } from "@/data/toys";
import {
  archGeometry,
  finGeometry,
  gearGeometry,
  getMats,
  makeArrowTexture,
  noseGeometry,
  PALETTE,
  segmentGeometry,
  starGeometry,
} from "./materials";

/** A mutable 0..1 value read every frame (scroll progress, explode amount…). */
export type Progress = MutableRefObject<number>;

export interface ToyProps {
  explode?: Progress;
}

const damp = THREE.MathUtils.damp;

/* ========================================================================== */
/*  1. Bow — the rainbow stacker                                              */
/* ========================================================================== */

const ARCHES = [
  { outer: 1.55, depth: 0.72, mat: "woodPale" },
  { outer: 1.25, depth: 0.64, mat: "cream" },
  { outer: 0.95, depth: 0.58, mat: "mustard" },
  { outer: 0.65, depth: 0.52, mat: "clay" },
  { outer: 0.35, depth: 0.46, mat: "sage" },
] as const;

export function RainbowToy({ explode }: ToyProps) {
  const mats = getMats();
  const refs = useRef<(THREE.Group | null)[]>([]);
  const geos = useMemo(
    () => ARCHES.map((a) => archGeometry(a.outer, a.outer - 0.22, a.depth)),
    []
  );
  const face = useMemo(() => archGeometry(1.55, 1.33, 0.05), []);

  useFrame((_, dt) => {
    const e = explode?.current ?? 0;
    refs.current.forEach((g, i) => {
      if (!g) return;
      g.position.z = damp(g.position.z, (i - 2) * 0.95 * e, 6, dt);
      g.rotation.y = damp(g.rotation.y, (i - 2) * 0.05 * e, 6, dt);
    });
  });

  return (
    <group>
      {ARCHES.map((a, i) => (
        <group
          key={a.mat}
          ref={(el) => {
            refs.current[i] = el;
          }}
        >
          <mesh geometry={geos[i]} material={mats[a.mat]} castShadow receiveShadow />
          {i === 0 && (
            <mesh
              geometry={face}
              material={mats.sky}
              position={[0, 0, a.depth / 2 + 0.03]}
              castShadow
            />
          )}
        </group>
      ))}
    </group>
  );
}

/* ========================================================================== */
/*  2. Cubby — the discovery cube                                             */
/* ========================================================================== */

export function CubeToy({ explode }: ToyProps) {
  const mats = getMats();
  const gearRefs = useRef<(THREE.Mesh | null)[]>([]);
  const topRef = useRef<THREE.Group>(null);
  const faceRef = useRef<THREE.Group>(null);
  const sideRef = useRef<THREE.Group>(null);
  const gears = useMemo(
    () => [
      { x: -0.38, y: 1.2, r: 0.32, teeth: 12, mat: mats.sage, dir: 1 },
      { x: 0.34, y: 1.22, r: 0.32, teeth: 12, mat: mats.rose, dir: -1 },
      { x: -0.38, y: 0.52, r: 0.3, teeth: 11, mat: mats.sky, dir: -1 },
      { x: 0.34, y: 0.5, r: 0.31, teeth: 12, mat: mats.butter, dir: 1 },
    ],
    [mats]
  );
  const geos = useMemo(
    () => gears.map((g) => gearGeometry(g.teeth, g.r, g.r * 0.78, 0.09)),
    [gears]
  );

  useFrame((_, dt) => {
    const e = explode?.current ?? 0;
    gearRefs.current.forEach((m, i) => {
      if (m) m.rotation.z += dt * 0.6 * gears[i].dir;
    });
    if (topRef.current) topRef.current.position.y = damp(topRef.current.position.y, e * 1.1, 6, dt);
    if (faceRef.current) faceRef.current.position.z = damp(faceRef.current.position.z, e * 0.9, 6, dt);
    if (sideRef.current) sideRef.current.position.x = damp(sideRef.current.position.x, e * 0.9, 6, dt);
  });

  return (
    <group>
      <RoundedBox args={[1.7, 1.7, 1.7]} radius={0.13} smoothness={5} position={[0, 0.85, 0]} castShadow receiveShadow>
        <primitive object={mats.wood} attach="material" />
      </RoundedBox>

      {/* quilted cotton top with loops + mirror */}
      <group ref={topRef}>
        <RoundedBox args={[1.46, 0.16, 1.46]} radius={0.07} position={[0, 1.76, 0]} castShadow>
          <primitive object={mats.fabric} attach="material" />
        </RoundedBox>
        {[
          { x: -0.46, m: mats.mustard },
          { x: -0.2, m: mats.sage },
          { x: 0.06, m: mats.rose },
        ].map((l, i) => (
          <RoundedBox key={i} args={[0.12, 0.34, 0.05]} radius={0.025} position={[l.x, 1.98, 0.42]} rotation={[0.25, 0, 0]} castShadow>
            <primitive object={l.m} attach="material" />
          </RoundedBox>
        ))}
        <mesh position={[0.4, 1.86, -0.32]} rotation={[Math.PI / 2, 0, 0]} castShadow material={mats.woodPale}>
          <torusGeometry args={[0.27, 0.07, 18, 44]} />
        </mesh>
        <mesh position={[0.4, 1.845, -0.32]} rotation={[-Math.PI / 2, 0, 0]} material={mats.mirror}>
          <circleGeometry args={[0.22, 36]} />
        </mesh>
      </group>

      {/* gear face (+Z) */}
      <group ref={faceRef}>
        {gears.map((g, i) => (
          <group key={i} position={[g.x, g.y, 0.9]}>
            <mesh
              ref={(el) => {
                gearRefs.current[i] = el;
              }}
              geometry={geos[i]}
              material={g.mat}
              castShadow
            />
            <mesh position={[0, 0, 0.08]} rotation={[Math.PI / 2, 0, 0]} material={mats.wood}>
              <cylinderGeometry args={[0.05, 0.05, 0.12, 14]} />
            </mesh>
          </group>
        ))}
      </group>

      {/* bead side (+X) */}
      <group ref={sideRef}>
        {[
          { y: 1.3, z: -0.28 },
          { y: 1.3, z: 0.02 },
          { y: 1.3, z: 0.32 },
        ].map((b, i) => (
          <mesh key={i} position={[0.88, b.y, b.z]} castShadow material={mats.woodPale}>
            <sphereGeometry args={[0.13, 20, 20]} />
          </mesh>
        ))}
        <mesh position={[0.9, 0.82, -0.3]} rotation={[0, 0, Math.PI / 2]} castShadow material={mats.woodPale}>
          <cylinderGeometry args={[0.13, 0.13, 0.1, 5]} />
        </mesh>
        <mesh position={[0.9, 0.82, 0.05]} castShadow material={mats.woodPale}>
          <boxGeometry args={[0.1, 0.24, 0.24]} />
        </mesh>
        <mesh position={[0.9, 0.82, 0.38]} rotation={[0, 0, Math.PI / 2]} castShadow material={mats.woodPale}>
          <cylinderGeometry args={[0.14, 0.14, 0.1, 24]} />
        </mesh>
        <mesh position={[0.9, 0.46, -0.14]} rotation={[Math.PI / 2, 0, 0]} castShadow material={mats.woodPale}>
          <torusGeometry args={[0.13, 0.05, 10, 20]} />
        </mesh>
        <mesh position={[0.9, 0.46, 0.2]} rotation={[0, Math.PI / 2, 0]} castShadow material={mats.woodPale}>
          <coneGeometry args={[0.16, 0.2, 3]} />
        </mesh>
      </group>
    </group>
  );
}

/* ========================================================================== */
/*  3. Nova (and Pip) — the rocket                                            */
/* ========================================================================== */

export function RocketToy({ explode }: ToyProps) {
  const mats = getMats();
  const stackRefs = useRef<(THREE.Group | null)[]>([]);
  const pipRef = useRef<THREE.Group>(null);
  const fins = useMemo(() => finGeometry(), []);
  const geo = useMemo(
    () => ({
      base: segmentGeometry(0.62, 0.55, 0.64),
      wood: segmentGeometry(0.55, 0.55, 0.66),
      mustard: segmentGeometry(0.55, 0.53, 0.6),
      navy: segmentGeometry(0.53, 0.49, 0.62),
      nose: noseGeometry(0.49, 1.05),
    }),
    []
  );
  const OFFSETS = [0.14, 0.78, 1.44, 2.04, 2.66];

  useFrame((state, dt) => {
    const e = explode?.current ?? 0;
    stackRefs.current.forEach((g, i) => {
      if (g) g.position.y = damp(g.position.y, OFFSETS[i] + i * 0.42 * e, 6, dt);
    });
    if (pipRef.current) {
      pipRef.current.position.x = damp(pipRef.current.position.x, 1.45 + e * 0.5, 6, dt);
      pipRef.current.rotation.z = Math.sin(state.clock.elapsedTime * 1.6) * 0.04;
    }
  });

  return (
    <group>
      {/* stages, bottom to top */}
      <group ref={(el) => { stackRefs.current[0] = el; }} position={[0, OFFSETS[0], 0]}>
        <mesh geometry={geo.base} material={mats.clay} castShadow receiveShadow />
        {[0, 1, 2].map((i) => (
          <group key={i} rotation={[0, (i * Math.PI * 2) / 3 + Math.PI / 6, 0]}>
            <mesh geometry={fins} material={mats.woodPale} position={[0.56, 0.06, 0]} castShadow />
          </group>
        ))}
      </group>
      <group ref={(el) => { stackRefs.current[1] = el; }} position={[0, OFFSETS[1], 0]}>
        <mesh geometry={geo.wood} material={mats.woodPale} castShadow receiveShadow />
        <mesh position={[0, 0.34, 0.552]} material={mats.clay} castShadow>
          <torusGeometry args={[0.15, 0.032, 14, 40]} />
        </mesh>
      </group>
      <group ref={(el) => { stackRefs.current[2] = el; }} position={[0, OFFSETS[2], 0]}>
        <mesh geometry={geo.mustard} material={mats.mustard} castShadow receiveShadow />
      </group>
      <group ref={(el) => { stackRefs.current[3] = el; }} position={[0, OFFSETS[3], 0]}>
        <mesh geometry={geo.navy} material={mats.ink} castShadow receiveShadow />
      </group>
      <group ref={(el) => { stackRefs.current[4] = el; }} position={[0, OFFSETS[4], 0]}>
        <mesh geometry={geo.nose} material={mats.woodPale} castShadow receiveShadow />
        <mesh position={[0, 0.95, 0]} material={mats.clay} castShadow>
          <coneGeometry args={[0.13, 0.28, 32]} />
        </mesh>
      </group>

      {/* Pip, the doubtful peg astronaut */}
      <group ref={pipRef} position={[1.45, 0, 0.45]}>
        <mesh position={[0, 0.42, 0]} material={mats.woodPale} castShadow>
          <capsuleGeometry args={[0.16, 0.44, 8, 18]} />
        </mesh>
        <mesh position={[0, 0.96, 0]} material={mats.woodPale} castShadow>
          <sphereGeometry args={[0.2, 24, 24]} />
        </mesh>
        <mesh position={[0, 1.0, 0.07]} material={mats.clay} castShadow>
          <torusGeometry args={[0.15, 0.035, 12, 32]} />
        </mesh>
        <mesh position={[0, 1.02, 0]} rotation={[0.15, 0, 0]} material={mats.ink} castShadow>
          <sphereGeometry args={[0.215, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2.2]} />
        </mesh>
        {[-0.055, 0.055].map((x) => (
          <mesh key={x} position={[x, 0.97, 0.185]} material={mats.ink}>
            <sphereGeometry args={[0.022, 10, 10]} />
          </mesh>
        ))}
        <RoundedBox args={[0.2, 0.14, 0.05]} radius={0.02} position={[0, 0.62, 0.155]} castShadow>
          <primitive object={mats.clay} attach="material" />
        </RoundedBox>
        {[-0.08, 0.08].map((x) => (
          <RoundedBox key={x} args={[0.13, 0.09, 0.2]} radius={0.03} position={[x, 0.06, 0.03]} castShadow>
            <primitive object={mats.ink} attach="material" />
          </RoundedBox>
        ))}
      </group>
    </group>
  );
}

/* ========================================================================== */
/*  4. Sol — the orbit board                                                  */
/* ========================================================================== */

const ORBIT_RINGS = [0.66, 0.98, 1.28, 1.54];

export function OrbitToy({ explode }: ToyProps) {
  const mats = getMats();
  const refs = useRef<(THREE.Group | null)[]>([]);
  const angles = useRef<number[]>([]);
  const sunRef = useRef<THREE.Mesh>(null);
  const planets = useMemo(
    () => [
      { ring: 0, a: 3.5, s: 0.11, m: mats.clay, v: 0.5 },
      { ring: 0, a: 0.3, s: 0.12, m: mats.clay, v: 0.42 },
      { ring: 1, a: 1.7, s: 0.17, m: mats.earth, v: 0.32 },
      { ring: 1, a: 4.4, s: 0.14, m: mats.cream, v: 0.3 },
      { ring: 2, a: 3.7, s: 0.21, m: mats.gasGiant, v: 0.22 },
      { ring: 3, a: 0.7, s: 0.2, m: mats.skyDeep, v: 0.16, ringed: true },
      { ring: 3, a: 5.7, s: 0.19, m: mats.sage, v: 0.14 },
      { ring: 3, a: 2.6, s: 0.19, m: mats.skyDeep, v: 0.13 },
    ],
    [mats]
  );

  useFrame((_, dt) => {
    const e = explode?.current ?? 0;
    planets.forEach((p, i) => {
      const g = refs.current[i];
      if (!g) return;
      angles.current[i] = (angles.current[i] ?? p.a) + dt * p.v * 0.6;
      const r = ORBIT_RINGS[p.ring] * (1 + 0.22 * e);
      const y = 0.22 + p.s * 0.55 + e * (0.55 + p.ring * 0.34);
      g.position.set(Math.cos(angles.current[i]) * r, damp(g.position.y, y, 6, dt), Math.sin(angles.current[i]) * r);
      g.rotation.y += dt * 0.6;
    });
    if (sunRef.current) {
      sunRef.current.position.y = damp(sunRef.current.position.y, 0.5 + e * 1.1, 6, dt);
      sunRef.current.rotation.y += dt * 0.25;
    }
  });

  return (
    <group>
      <RoundedBox args={[3.5, 0.22, 3.5]} radius={0.1} smoothness={4} position={[0, 0.11, 0]} castShadow receiveShadow>
        <primitive object={mats.wood} attach="material" />
      </RoundedBox>
      {ORBIT_RINGS.map((r) => (
        <mesh key={r} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.2235, 0]} material={mats.groove} receiveShadow>
          <ringGeometry args={[r - 0.03, r + 0.03, 96]} />
        </mesh>
      ))}
      <mesh ref={sunRef} position={[0, 0.5, 0]} material={mats.gold} castShadow>
        <sphereGeometry args={[0.4, 40, 40]} />
      </mesh>
      {planets.map((p, i) => (
        <group
          key={i}
          ref={(el) => {
            refs.current[i] = el;
          }}
        >
          <mesh material={p.m} castShadow>
            <sphereGeometry args={[p.s, 28, 28]} />
          </mesh>
          {"ringed" in p && p.ringed && (
            <mesh rotation={[Math.PI / 2.3, 0, 0]} material={mats.gold} castShadow>
              <torusGeometry args={[p.s * 1.45, 0.03, 10, 40]} />
            </mesh>
          )}
        </group>
      ))}
    </group>
  );
}

/* ========================================================================== */
/*  5. Volt — the circuit console                                             */
/* ========================================================================== */

export function CircuitToy({ explode }: ToyProps) {
  const mats = getMats();
  const fanRef = useRef<THREE.Group>(null);
  const leverRef = useRef<THREE.Group>(null);
  const bulbRef = useRef<THREE.Mesh>(null);
  const lightRef = useRef<THREE.PointLight>(null);
  const modRefs = useRef<(THREE.Group | null)[]>([]);
  const bulbMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const MOD_X = [-1.75, -0.85, 0.05, 0.95, 1.85];

  useFrame((state, dt) => {
    const t = state.clock.elapsedTime;
    const e = explode?.current ?? 0;
    if (fanRef.current) fanRef.current.rotation.y += dt * 14;
    if (leverRef.current) {
      // the switch clicks open and closed
      const on = Math.sin(t * 0.9) > -0.35;
      leverRef.current.rotation.z = damp(leverRef.current.rotation.z, on ? 0.45 : -0.45, 14, dt);
    }
    const pulse = 0.85 + Math.sin(t * 3) * 0.12;
    if (bulbMatRef.current) bulbMatRef.current.emissiveIntensity = pulse;
    if (lightRef.current) lightRef.current.intensity = 1.6 * pulse;
    modRefs.current.forEach((g, i) => {
      if (g) g.position.y = damp(g.position.y, 0.28 + e * (0.4 + i * 0.28), 6, dt);
    });
  });

  const nut = (x: number) => (
    <mesh key={x} position={[x, 0.46, 0]} rotation={[0, 0, Math.PI / 2]} material={mats.brass} castShadow>
      <cylinderGeometry args={[0.1, 0.1, 0.16, 6]} />
    </mesh>
  );

  return (
    <group>
      {[-1.3, 0.2, 1.4].map((x, i) => (
        <RoundedBox
          key={x}
          args={[i === 1 ? 1.3 : 1.7, 0.28, 1.05]}
          radius={0.07}
          position={[x - (i === 0 ? 0.2 : 0) + (i === 2 ? 0.25 : 0), 0.14, 0]}
          castShadow
          receiveShadow
        >
          <primitive object={mats.wood} attach="material" />
        </RoundedBox>
      ))}

      {[-1.3, -0.4, 0.5, 1.4].map((x) => nut(x))}

      {/* battery */}
      <group ref={(el) => { modRefs.current[0] = el; }} position={[MOD_X[0], 0.28, 0]}>
        <RoundedBox args={[1.0, 0.62, 0.66]} radius={0.16} smoothness={5} position={[0, 0.31, 0]} castShadow>
          <primitive object={mats.clay} attach="material" />
        </RoundedBox>
        {[-0.2, 0.2].map((x) => (
          <mesh key={x} position={[x, 0.31, 0.34]} rotation={[Math.PI / 2, 0, 0]} material={mats.brass}>
            <cylinderGeometry args={[0.085, 0.085, 0.05, 20]} />
          </mesh>
        ))}
      </group>

      {/* switch */}
      <group ref={(el) => { modRefs.current[1] = el; }} position={[MOD_X[1], 0.28, 0]}>
        <RoundedBox args={[0.82, 0.34, 0.66]} radius={0.15} smoothness={5} position={[0, 0.17, 0]} castShadow>
          <primitive object={mats.sage} attach="material" />
        </RoundedBox>
        <group ref={leverRef} position={[0, 0.34, 0]}>
          <RoundedBox args={[0.1, 0.3, 0.2]} radius={0.04} position={[0, 0.14, 0]} castShadow>
            <primitive object={mats.sageLight} attach="material" />
          </RoundedBox>
        </group>
      </group>

      {/* button */}
      <group ref={(el) => { modRefs.current[2] = el; }} position={[MOD_X[2], 0.28, 0]}>
        <mesh position={[0, 0.17, 0]} material={mats.coral} castShadow>
          <cylinderGeometry args={[0.34, 0.36, 0.34, 40]} />
        </mesh>
        <mesh position={[0, 0.38, 0]} material={mats.blush} castShadow>
          <cylinderGeometry args={[0.2, 0.22, 0.12, 32]} />
        </mesh>
      </group>

      {/* bulb */}
      <group ref={(el) => { modRefs.current[3] = el; }} position={[MOD_X[3], 0.28, 0]}>
        <mesh position={[0, 0.17, 0]} material={mats.blush} castShadow>
          <cylinderGeometry args={[0.38, 0.4, 0.34, 40]} />
        </mesh>
        <mesh ref={bulbRef} position={[0, 0.52, 0]}>
          <sphereGeometry args={[0.3, 32, 32, 0, Math.PI * 2, 0, Math.PI / 1.7]} />
          <meshStandardMaterial
            ref={bulbMatRef}
            color="#f6dcae"
            emissive="#ffb347"
            emissiveIntensity={0.9}
            roughness={0.25}
            transparent
            opacity={0.92}
          />
        </mesh>
        <pointLight ref={lightRef} position={[0, 0.6, 0.2]} color="#ffb347" distance={5} decay={2} />
      </group>

      {/* fan */}
      <group ref={(el) => { modRefs.current[4] = el; }} position={[MOD_X[4], 0.28, 0]}>
        <mesh position={[0, 0.3, 0]} material={mats.sage} castShadow>
          <cylinderGeometry args={[0.32, 0.4, 0.6, 40]} />
        </mesh>
        <group ref={fanRef} position={[0, 0.7, 0]}>
          <mesh material={mats.mustard} castShadow>
            <sphereGeometry args={[0.13, 20, 20]} />
          </mesh>
          {[0, Math.PI * 0.66, Math.PI * 1.33].map((a, i) => (
            <group key={i} rotation={[0, a, 0]}>
              <mesh position={[0.34, 0, 0]} rotation={[0.25, 0, 0]} material={i === 1 ? mats.sky : mats.mustard} castShadow>
                <sphereGeometry args={[0.3, 20, 10]} />
              </mesh>
            </group>
          ))}
        </group>
      </group>
    </group>
  );
}

/* ========================================================================== */
/*  6. Rollo — the TactileBot                                                 */
/* ========================================================================== */

export function BotToy({ explode }: ToyProps) {
  const mats = getMats();
  const bodyRef = useRef<THREE.Group>(null);
  const eyeRef = useRef<THREE.Group>(null);
  const wheelRefs = useRef<(THREE.Group | null)[]>([]);
  const tilesRef = useRef<THREE.Group>(null);
  const topRef = useRef<THREE.Group>(null);
  const arrows = useMemo(
    () => ({
      up: makeArrowTexture("up", PALETTE.sage),
      left: makeArrowTexture("left", PALETTE.clay),
      right: makeArrowTexture("right", PALETTE.sage),
      loop: makeArrowTexture("loop", PALETTE.clay),
    }),
    []
  );
  const TILES: { x: number; z: number; k: keyof typeof arrows }[] = [
    { x: 0.0, z: 1.55, k: "up" },
    { x: 0.5, z: 1.6, k: "left" },
    { x: 1.0, z: 1.55, k: "up" },
    { x: 0.25, z: 2.05, k: "right" },
    { x: 0.75, z: 2.1, k: "up" },
    { x: 1.25, z: 2.05, k: "loop" },
  ];

  useFrame((state, dt) => {
    const t = state.clock.elapsedTime;
    const e = explode?.current ?? 0;
    if (bodyRef.current) bodyRef.current.position.y = Math.sin(t * 2.2) * 0.02;
    if (eyeRef.current) {
      // a slow blink
      const b = Math.sin(t * 1.3);
      eyeRef.current.scale.y = b > 0.97 ? 0.15 : 1;
    }
    wheelRefs.current.forEach((w) => {
      if (w) w.rotation.x += dt * 1.2;
    });
    if (topRef.current) topRef.current.position.y = damp(topRef.current.position.y, e * 1.0, 6, dt);
    if (tilesRef.current) tilesRef.current.position.z = damp(tilesRef.current.position.z, e * 0.8, 6, dt);
  });

  return (
    <group position={[-0.4, 0, -0.3]}>
      <group ref={bodyRef}>
        {/* lower shell + side panels */}
        <RoundedBox args={[1.8, 1.05, 1.5]} radius={0.38} smoothness={6} position={[0, 0.82, 0]} castShadow receiveShadow>
          <primitive object={mats.wood} attach="material" />
        </RoundedBox>
        <RoundedBox args={[1.86, 0.6, 0.9]} radius={0.24} smoothness={5} position={[0, 0.66, 0.1]} castShadow>
          <primitive object={mats.sage} attach="material" />
        </RoundedBox>

        <group ref={topRef}>
          {/* cap */}
          <RoundedBox args={[1.5, 0.5, 1.3]} radius={0.24} smoothness={6} position={[0, 1.48, -0.02]} castShadow>
            <primitive object={mats.wood} attach="material" />
          </RoundedBox>
          {[-0.28, 0, 0.28].map((x, i) => (
            <mesh key={i} position={[x, 1.74, 0.0 + (i === 1 ? -0.1 : 0.05)]} material={mats.sage} castShadow>
              <cylinderGeometry args={[0.085, 0.085, 0.06, 24]} />
            </mesh>
          ))}
        </group>

        {/* visor */}
        <RoundedBox args={[1.28, 0.72, 0.16]} radius={0.3} smoothness={5} position={[0, 1.18, 0.7]} castShadow>
          <primitive object={mats.sage} attach="material" />
        </RoundedBox>
        <RoundedBox args={[1.02, 0.5, 0.12]} radius={0.22} smoothness={5} position={[0, 1.18, 0.78]}>
          <meshStandardMaterial color="#141b30" roughness={0.22} metalness={0.1} />
        </RoundedBox>
        <group ref={eyeRef} position={[0, 1.18, 0.86]}>
          {[-0.24, 0.24].map((x) => (
            <mesh key={x} position={[x, 0, 0]}>
              <capsuleGeometry args={[0.06, 0.1, 6, 12]} />
              <meshStandardMaterial color="#ffd36b" emissive="#ffb21f" emissiveIntensity={1.6} />
            </mesh>
          ))}
        </group>

        {/* wheels */}
        {[
          [-0.95, 0.42, 0.5],
          [0.95, 0.42, 0.5],
          [-0.95, 0.42, -0.5],
          [0.95, 0.42, -0.5],
        ].map(([x, y, z], i) => (
          <group key={i} position={[x, y, z]}>
            <group
              ref={(el) => {
                wheelRefs.current[i] = el;
              }}
            >
              <mesh rotation={[0, Math.PI / 2, 0]} material={mats.rubber} castShadow>
                <torusGeometry args={[0.28, 0.12, 14, 28]} />
              </mesh>
              <mesh rotation={[0, 0, Math.PI / 2]} material={mats.woodPale} castShadow>
                <cylinderGeometry args={[0.24, 0.24, 0.26, 28]} />
              </mesh>
            </group>
          </group>
        ))}
      </group>

      {/* command tiles */}
      <group ref={tilesRef}>
        {TILES.map((t, i) => (
          <group key={i} position={[t.x - 0.1, 0.06, t.z]} rotation={[0, (i % 3) * 0.12 - 0.12, 0]}>
            <RoundedBox args={[0.42, 0.1, 0.42]} radius={0.035} castShadow receiveShadow>
              <primitive object={mats.woodPale} attach="material" />
            </RoundedBox>
            <mesh position={[0, 0.056, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <planeGeometry args={[0.3, 0.3]} />
              <meshStandardMaterial map={arrows[t.k]} transparent roughness={0.7} />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  );
}

/* ========================================================================== */
/*  Small props for the hero                                                  */
/* ========================================================================== */

export function StarProp({ color = "mustard" }: { color?: "mustard" | "clay" | "sage" | "sky" }) {
  const mats = getMats();
  const geo = useMemo(() => starGeometry(0.5, 0.24, 0.2), []);
  return <mesh geometry={geo} material={mats[color]} castShadow />;
}

export function BallProp({ color = "clay", r = 0.4 }: { color?: "clay" | "sky" | "sage" | "mustard"; r?: number }) {
  const mats = getMats();
  return (
    <mesh material={mats[color]} castShadow>
      <sphereGeometry args={[r, 32, 32]} />
    </mesh>
  );
}

export function PegProp() {
  const mats = getMats();
  return (
    <group scale={1.5}>
      <mesh position={[0, 0.3, 0]} material={mats.woodPale} castShadow>
        <capsuleGeometry args={[0.14, 0.3, 8, 16]} />
      </mesh>
      <mesh position={[0, 0.7, 0]} material={mats.woodPale} castShadow>
        <sphereGeometry args={[0.18, 20, 20]} />
      </mesh>
      <mesh position={[0, 0.73, 0.06]} material={mats.clay}>
        <torusGeometry args={[0.13, 0.03, 10, 28]} />
      </mesh>
    </group>
  );
}

/* ========================================================================== */

export const TOY_COMPONENTS: Record<ToyVariant, ComponentType<ToyProps>> = {
  rainbow: RainbowToy,
  cube: CubeToy,
  rocket: RocketToy,
  orbit: OrbitToy,
  circuit: CircuitToy,
  bot: BotToy,
};

/** How each model is scaled / lifted / turned so all six sit nicely in one viewer. */
export const TOY_FRAMING: Record<
  ToyVariant,
  { scale: number; y: number; rotY: number; centerX: number }
> = {
  rainbow: { scale: 0.98, y: 0, rotY: 0.5, centerX: 0 },
  cube: { scale: 1.02, y: 0, rotY: -0.55, centerX: 0 },
  rocket: { scale: 0.74, y: 0, rotY: 0.2, centerX: -0.55 },
  orbit: { scale: 0.86, y: 0, rotY: 0.4, centerX: 0 },
  circuit: { scale: 0.62, y: 0, rotY: 0.35, centerX: 0 },
  bot: { scale: 0.92, y: 0, rotY: -0.5, centerX: 0 },
};
