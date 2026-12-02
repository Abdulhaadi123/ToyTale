"use client";

import type { ReactNode, RefObject } from "react";
import { Canvas } from "@react-three/fiber";
import { ContactShadows, Environment, Lightformer } from "@react-three/drei";
import * as THREE from "three";
import { quietThreeDeprecations } from "@/lib/quietThree";

quietThreeDeprecations();

export interface StageCanvasProps {
  /** false = freeze (off-screen); the canvas keeps its last frame */
  active?: boolean;
  camera?: { position: [number, number, number]; fov?: number };
  dpr?: [number, number];
  eventSource?: RefObject<HTMLElement | null>;
  className?: string;
  /** soft contact shadow on the ground; pass false to skip */
  contactShadow?: false | { y?: number; scale?: number; opacity?: number };
  /** let the key light cast real shadows */
  shadows?: boolean;
  children: ReactNode;
}

/** A procedural studio: warm key, cool fill, softbox reflections. No HDR downloads. */
function Rig({ shadows }: { shadows: boolean }) {
  return (
    <>
      <ambientLight intensity={0.5} />
      <hemisphereLight args={["#fff6e2", "#cdb892", 0.7]} />
      <directionalLight
        castShadow={shadows}
        position={[5, 8, 6]}
        intensity={2.5}
        color="#fff0d6"
        shadow-mapSize={[1024, 1024]}
        shadow-camera-near={1}
        shadow-camera-far={30}
        shadow-camera-left={-8}
        shadow-camera-right={8}
        shadow-camera-top={8}
        shadow-camera-bottom={-8}
        shadow-bias={-0.0003}
        shadow-normalBias={0.025}
        shadow-radius={5}
      />
      <directionalLight position={[-6, 3, -2]} intensity={0.9} color="#cfe2f3" />
      <Environment resolution={256} frames={1}>
        <Lightformer form="rect" intensity={2.4} position={[0, 6, 4]} scale={[12, 3, 1]} color="#fff4de" />
        <Lightformer form="rect" intensity={1.3} position={[-7, 2, 3]} rotation-y={Math.PI / 2} scale={[8, 4, 1]} color="#d8e8f5" />
        <Lightformer form="rect" intensity={1.1} position={[7, 1, -3]} rotation-y={-Math.PI / 2} scale={[8, 3, 1]} color="#ffe2b8" />
        <Lightformer form="rect" intensity={0.8} position={[0, -3, 5]} rotation-x={-Math.PI / 2} scale={[10, 6, 1]} color="#f3dcc0" />
      </Environment>
    </>
  );
}

export function StageCanvas({
  active = true,
  camera = { position: [0, 2.6, 8], fov: 34 },
  dpr = [1, 1.75],
  eventSource,
  className,
  contactShadow = { y: 0.002, scale: 14, opacity: 0.42 },
  shadows = true,
  children,
}: StageCanvasProps) {
  return (
    <Canvas
      className={className}
      frameloop={active ? "always" : "demand"}
      dpr={dpr}
      shadows={shadows ? "percentage" : false}
      camera={{ position: camera.position, fov: camera.fov ?? 34, near: 0.1, far: 80 }}
      gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
      eventSource={eventSource as RefObject<HTMLElement> | undefined}
      eventPrefix="client"
      onCreated={({ gl }) => {
        gl.toneMapping = THREE.NeutralToneMapping;
        gl.toneMappingExposure = 1.02;
        gl.setClearColor(0x000000, 0);
      }}
    >
      <Rig shadows={shadows} />
      {children}
      {contactShadow && (
        <ContactShadows
          position={[0, contactShadow.y ?? 0.002, 0]}
          scale={contactShadow.scale ?? 14}
          opacity={contactShadow.opacity ?? 0.42}
          blur={2.6}
          far={4.5}
          resolution={512}
          color="#3a2716"
        />
      )}
    </Canvas>
  );
}
