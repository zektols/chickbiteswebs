'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { ContactShadows, Environment, Float } from '@react-three/drei';
import * as THREE from 'three';

interface MascotProps {
  scrollProgress?: number;
  reducedMotion?: boolean;
  onInteract?: () => void;
}

function SeasoningParticles({ reducedMotion }: { reducedMotion: boolean }) {
  const groupRef = useRef<THREE.Group>(null);
  const particles = useMemo(
    () => [
      { pos: [-1.55, 0.75, -0.3] as [number, number, number], color: '#E97826', size: 0.08 },
      { pos: [1.5, 0.55, 0.25] as [number, number, number], color: '#F2B64D', size: 0.09 },
      { pos: [-1.2, -0.55, 0.55] as [number, number, number], color: '#4A2615', size: 0.06 },
      { pos: [1.3, -0.45, -0.4] as [number, number, number], color: '#E97826', size: 0.07 },
      { pos: [0.15, 1.35, -0.5] as [number, number, number], color: '#FFD45D', size: 0.07 },
    ],
    []
  );

  useFrame((_, delta) => {
    if (reducedMotion || !groupRef.current) return;
    groupRef.current.rotation.y += delta * 0.22;
  });

  return (
    <group ref={groupRef}>
      {particles.map((p, idx) => (
        <mesh key={idx} position={p.pos} rotation={[idx * 0.6, idx * 0.9, 0]}>
          <dodecahedronGeometry args={[p.size, 0]} />
          <meshStandardMaterial color={p.color} roughness={0.4} metalness={0.05} />
        </mesh>
      ))}
    </group>
  );
}

function ProceduralChickCharacter({
  scrollProgress = 0,
  reducedMotion = false,
  onInteract,
}: MascotProps) {
  const rootRef = useRef<THREE.Group>(null);
  const leftWingRef = useRef<THREE.Group>(null);
  const rightWingRef = useRef<THREE.Group>(null);
  const leftEyeRef = useRef<THREE.Mesh>(null);
  const rightEyeRef = useRef<THREE.Mesh>(null);

  const [hovered, setHovered] = useState(false);
  const bounceVel = useRef(0);
  const bounceY = useRef(0);
  const nextBlinkAt = useRef(2.5);
  const blinkProgress = useRef(0);

  useEffect(() => {
    document.body.style.cursor = hovered ? 'pointer' : 'auto';
    return () => {
      document.body.style.cursor = 'auto';
    };
  }, [hovered]);

  const triggerBounce = () => {
    bounceVel.current = 0.14;
    onInteract?.();
  };

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = state.clock.getElapsedTime();

    if (!rootRef.current) return;

    // 1. Cursor follow + scroll pose rotation
    const targetRotY = state.pointer.x * 0.42 + scrollProgress * 0.55;
    const targetRotX = -state.pointer.y * 0.18 + (hovered ? -0.06 : 0);

    rootRef.current.rotation.y = THREE.MathUtils.lerp(
      rootRef.current.rotation.y,
      targetRotY,
      reducedMotion ? 0.05 : 0.1
    );
    rootRef.current.rotation.x = THREE.MathUtils.lerp(
      rootRef.current.rotation.x,
      targetRotX,
      reducedMotion ? 0.05 : 0.1
    );

    // 2. Gentle idle breathing + interactive click bounce
    if (bounceY.current > 0 || bounceVel.current !== 0) {
      bounceY.current += bounceVel.current;
      bounceVel.current -= 0.012;
      if (bounceY.current <= 0) {
        bounceY.current = 0;
        bounceVel.current = 0;
      }
    }

    const breathe = reducedMotion ? 0 : Math.sin(t * 2.1) * 0.04;
    rootRef.current.position.y = breathe + bounceY.current;

    const targetScale = hovered ? 1.06 : 1;
    const s = THREE.MathUtils.lerp(rootRef.current.scale.x, targetScale, 0.12);
    rootRef.current.scale.set(s, s, s);

    // 3. Wing flutter on idle / hover / bounce
    const flapSpeed = hovered || bounceY.current > 0.01 ? 14 : 3.2;
    const flapAmp = hovered || bounceY.current > 0.01 ? 0.38 : 0.08;
    const flap = reducedMotion ? 0 : Math.sin(t * flapSpeed) * flapAmp;

    if (leftWingRef.current && rightWingRef.current) {
      leftWingRef.current.rotation.z = 0.28 + flap;
      rightWingRef.current.rotation.z = -0.28 - flap;
    }

    // 4. Natural blinking
    if (!reducedMotion && leftEyeRef.current && rightEyeRef.current) {
      if (t >= nextBlinkAt.current) {
        blinkProgress.current += dt * 9;
        const blinkScale = Math.max(0.08, Math.abs(Math.cos(blinkProgress.current * Math.PI)));
        leftEyeRef.current.scale.y = blinkScale;
        rightEyeRef.current.scale.y = blinkScale;
        if (blinkProgress.current >= 1) {
          blinkProgress.current = 0;
          leftEyeRef.current.scale.y = 1;
          rightEyeRef.current.scale.y = 1;
          nextBlinkAt.current = t + 2.8 + Math.random() * 2.5;
        }
      }
    }
  });

  return (
    <group
      ref={rootRef}
      onPointerOver={() => setHovered(true)}
      onPointerOut={() => setHovered(false)}
      onClick={triggerBounce}
    >
      {/* Rounded Chubby Body */}
      <mesh position={[0, -0.08, 0]} castShadow receiveShadow scale={[1, 0.96, 0.94]}>
        <sphereGeometry args={[0.88, 48, 48]} />
        <meshStandardMaterial color="#FFD45D" roughness={0.34} metalness={0.04} />
      </mesh>

      {/* Soft Cream Belly Highlight */}
      <mesh position={[0, -0.2, 0.45]} scale={[0.72, 0.68, 0.55]}>
        <sphereGeometry args={[0.72, 32, 32]} />
        <meshStandardMaterial color="#FFF8EB" roughness={0.45} metalness={0.02} />
      </mesh>

      {/* Cute Top Feather Tuft */}
      <group position={[0, 0.82, 0.05]}>
        <mesh position={[-0.08, 0.05, 0]} rotation={[0.1, 0, 0.25]} castShadow>
          <capsuleGeometry args={[0.075, 0.16, 12, 20]} />
          <meshStandardMaterial color="#FFD45D" roughness={0.34} />
        </mesh>
        <mesh position={[0.07, 0.02, -0.03]} rotation={[-0.1, 0, -0.3]} castShadow>
          <capsuleGeometry args={[0.065, 0.12, 12, 20]} />
          <meshStandardMaterial color="#F2B64D" roughness={0.34} />
        </mesh>
      </group>

      {/* Expressive Eyes + Catchlights */}
      <group position={[0, 0.18, 0.76]}>
        <mesh ref={leftEyeRef} position={[-0.27, 0, 0]}>
          <sphereGeometry args={[0.115, 24, 24]} />
          <meshStandardMaterial color="#24201D" roughness={0.15} metalness={0.1} />
        </mesh>
        <mesh position={[-0.23, 0.045, 0.095]}>
          <sphereGeometry args={[0.032, 12, 12]} />
          <meshBasicMaterial color="#FFFFFF" />
        </mesh>

        <mesh ref={rightEyeRef} position={[0.27, 0, 0]}>
          <sphereGeometry args={[0.115, 24, 24]} />
          <meshStandardMaterial color="#24201D" roughness={0.15} metalness={0.1} />
        </mesh>
        <mesh position={[0.31, 0.045, 0.095]}>
          <sphereGeometry args={[0.032, 12, 12]} />
          <meshBasicMaterial color="#FFFFFF" />
        </mesh>
      </group>

      {/* Subtle Rosy Cheeks */}
      <mesh position={[-0.44, 0.04, 0.65]} scale={[1.2, 0.75, 0.4]}>
        <sphereGeometry args={[0.1, 16, 16]} />
        <meshStandardMaterial color="#E97826" roughness={0.5} transparent opacity={0.45} />
      </mesh>
      <mesh position={[0.44, 0.04, 0.65]} scale={[1.2, 0.75, 0.4]}>
        <sphereGeometry args={[0.1, 16, 16]} />
        <meshStandardMaterial color="#E97826" roughness={0.5} transparent opacity={0.45} />
      </mesh>

      {/* Small Orange Beak (Upper + Lower) */}
      <group position={[0, 0.02, 0.87]}>
        <mesh rotation={[Math.PI * 0.46, 0, 0]} scale={[1.15, 1, 0.75]} castShadow>
          <coneGeometry args={[0.14, 0.24, 24]} />
          <meshStandardMaterial color="#E97826" roughness={0.3} metalness={0.05} />
        </mesh>
        <mesh position={[0, -0.055, -0.03]} rotation={[Math.PI * 0.56, 0, 0]} scale={[0.9, 0.8, 0.6]}>
          <coneGeometry args={[0.1, 0.16, 20]} />
          <meshStandardMaterial color="#D66214" roughness={0.35} />
        </mesh>
      </group>

      {/* Small Articulated Wings */}
      <group ref={leftWingRef} position={[-0.84, -0.06, 0.02]}>
        <mesh position={[-0.08, -0.08, 0]} rotation={[0, 0, 0.22]} scale={[0.55, 1.05, 0.75]} castShadow>
          <sphereGeometry args={[0.28, 24, 24]} />
          <meshStandardMaterial color="#F2B64D" roughness={0.36} />
        </mesh>
      </group>
      <group ref={rightWingRef} position={[0.84, -0.06, 0.02]}>
        <mesh position={[0.08, -0.08, 0]} rotation={[0, 0, -0.22]} scale={[0.55, 1.05, 0.75]} castShadow>
          <sphereGeometry args={[0.28, 24, 24]} />
          <meshStandardMaterial color="#F2B64D" roughness={0.36} />
        </mesh>
      </group>

      {/* Cute Feet */}
      <mesh position={[-0.28, -0.96, 0.16]} scale={[1, 0.45, 1.35]} castShadow>
        <sphereGeometry args={[0.16, 20, 20]} />
        <meshStandardMaterial color="#E97826" roughness={0.35} />
      </mesh>
      <mesh position={[0.28, -0.96, 0.16]} scale={[1, 0.45, 1.35]} castShadow>
        <sphereGeometry args={[0.16, 20, 20]} />
        <meshStandardMaterial color="#E97826" roughness={0.35} />
      </mesh>
    </group>
  );
}

export function ChickMascotScene({
  scrollProgress = 0,
  reducedMotion = false,
  onInteract,
}: MascotProps) {
  return (
    <Canvas
      shadows
      dpr={[1, 1.75]}
      camera={{ position: [0, 0.15, 4.1], fov: 36 }}
      gl={{ antialias: true, alpha: true }}
      className="h-full w-full"
    >
      <ambientLight intensity={0.75} />
      <directionalLight
        position={[4, 6, 5]}
        intensity={1.35}
        color="#FFF8EB"
        castShadow
        shadow-mapSize={[512, 512]}
      />
      <pointLight position={[-4, 2, 3]} intensity={0.7} color="#FFD45D" />
      <pointLight position={[3, -2, -3]} intensity={0.45} color="#E97826" />

      <Float
        speed={reducedMotion ? 0 : 1.6}
        rotationIntensity={reducedMotion ? 0 : 0.12}
        floatIntensity={reducedMotion ? 0 : 0.25}
      >
        <ProceduralChickCharacter
          scrollProgress={scrollProgress}
          reducedMotion={reducedMotion}
          onInteract={onInteract}
        />
      </Float>

      <SeasoningParticles reducedMotion={reducedMotion} />

      <ContactShadows
        position={[0, -1.25, 0]}
        opacity={0.32}
        scale={4.5}
        blur={2.4}
        far={2.6}
        color="#4A2615"
      />
      <Environment preset="sunset" />
    </Canvas>
  );
}
