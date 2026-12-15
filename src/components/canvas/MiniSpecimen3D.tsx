'use client';

import React, { useRef, useMemo, useLayoutEffect, useEffect, useState, Suspense } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Float, OrbitControls, useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { ModelErrorBoundary } from './ModelErrorBoundary';

const DRACO_DECODER_PATH = '/draco/';

// ─── Reusable GLB Model Loader with Auto-Centering and Normalization ───
function GLBSpecimenMesh({
  url,
  scale = 1,
  rotationSpeed = 0.35,
}: {
  url: string;
  scale?: number;
  rotationSpeed?: number;
}) {
  const { scene } = useGLTF(url, DRACO_DECODER_PATH);
  const groupRef = useRef<THREE.Group>(null);
  const clonedScene = useMemo(() => scene.clone(), [scene]);

  useLayoutEffect(() => {
    if (!clonedScene) return;
    const box = new THREE.Box3().setFromObject(clonedScene);
    const center = new THREE.Vector3();
    const size = new THREE.Vector3();
    box.getCenter(center);
    box.getSize(size);

    // Center geometry at origin
    clonedScene.position.x = -center.x;
    clonedScene.position.y = -center.y;
    clonedScene.position.z = -center.z;

    const maxDim = Math.max(size.x, size.y, size.z);
    if (maxDim > 0 && groupRef.current) {
      const normalizedScale = (1.75 / maxDim) * scale;
      groupRef.current.scale.setScalar(normalizedScale);
    }
  }, [clonedScene, scale]);

  useFrame((_, delta) => {
    if (groupRef.current) {
      groupRef.current.rotation.y += delta * rotationSpeed;
    }
  });

  return (
    <group ref={groupRef}>
      <primitive object={clonedScene} />
    </group>
  );
}

// 1. TRILOBITE PARADOXIDES (Segmented Exoskeleton & Compound Eyes)
function TrilobiteMesh() {
  const groupRef = useRef<THREE.Group>(null);
  useFrame((_, delta) => {
    if (groupRef.current) groupRef.current.rotation.y += delta * 0.4;
  });

  return (
    <group ref={groupRef} scale={[0.85, 0.85, 0.85]} rotation={[0.4, 0, 0]}>
      {/* Cephalon Head Shield */}
      <mesh position={[0, 0.55, 0]}>
        <cylinderGeometry args={[0.7, 0.8, 0.16, 16, 1, false, -Math.PI / 2, Math.PI]} />
        <meshStandardMaterial color="#78716c" roughness={0.7} metalness={0.25} />
      </mesh>
      {/* Genal spines */}
      {[-0.65, 0.65].map((x, idx) => (
        <mesh key={idx} position={[x, 0.35, 0]} rotation={[0, 0, idx === 0 ? 0.3 : -0.3]}>
          <coneGeometry args={[0.06, 0.45, 6]} />
          <meshStandardMaterial color="#57534e" roughness={0.7} />
        </mesh>
      ))}
      {/* Compound optics */}
      {[-0.32, 0.32].map((x, idx) => (
        <mesh key={idx} position={[x, 0.6, 0.1]}>
          <sphereGeometry args={[0.08, 10, 10]} />
          <meshStandardMaterial color="#f59e0b" roughness={0.25} metalness={0.8} />
        </mesh>
      ))}
      {/* Articulated thoracic pleurae segments */}
      {[0.36, 0.22, 0.08, -0.06, -0.2, -0.34].map((y, idx) => (
        <mesh key={idx} position={[0, y, 0]}>
          <boxGeometry args={[1.25 - idx * 0.12, 0.11, 0.12]} />
          <meshStandardMaterial
            color={idx % 2 === 0 ? '#57534e' : '#44403c'}
            roughness={0.75}
            metalness={0.2}
          />
        </mesh>
      ))}
      {/* Pygidium (Tail shield) */}
      <mesh position={[0, -0.52, 0]}>
        <cylinderGeometry args={[0.35, 0.15, 0.14, 12, 1, false, Math.PI / 2, Math.PI]} />
        <meshStandardMaterial color="#57534e" roughness={0.8} metalness={0.2} />
      </mesh>
    </group>
  );
}

// 2. STROMATOLITE (Layered microbial dome)
function StromatoliteMesh() {
  const groupRef = useRef<THREE.Group>(null);
  useFrame((_, delta) => {
    if (groupRef.current) groupRef.current.rotation.y += delta * 0.4;
  });

  return (
    <group ref={groupRef} scale={[0.85, 0.85, 0.85]}>
      {[0.9, 0.75, 0.6, 0.45, 0.3].map((r, i) => (
        <mesh key={i} position={[0, i * 0.22 - 0.4, 0]}>
          <cylinderGeometry args={[r * 0.85, r, 0.2, 16]} />
          <meshStandardMaterial
            color={i % 2 === 0 ? '#b45309' : '#d97706'}
            roughness={0.8}
            metalness={0.1}
          />
        </mesh>
      ))}
    </group>
  );
}

// 3. ARCHAEOPTERYX (Limestone slab with carbonized relief)
function ArchaeopteryxMesh() {
  const groupRef = useRef<THREE.Group>(null);
  useFrame((_, delta) => {
    if (groupRef.current) groupRef.current.rotation.y += delta * 0.35;
  });

  return (
    <group ref={groupRef} scale={[0.8, 0.8, 0.8]} rotation={[0.2, 0.3, 0]}>
      <mesh>
        <boxGeometry args={[1.8, 1.4, 0.15]} />
        <meshStandardMaterial color="#f5f0e6" roughness={0.9} />
      </mesh>
      <mesh position={[0, 0, 0.08]}>
        <torusGeometry args={[0.45, 0.05, 8, 24]} />
        <meshStandardMaterial color="#451a03" roughness={0.6} />
      </mesh>
      <mesh position={[0.2, 0.2, 0.08]} rotation={[0, 0, 0.5]}>
        <boxGeometry args={[0.06, 0.6, 0.03]} />
        <meshStandardMaterial color="#451a03" roughness={0.6} />
      </mesh>
    </group>
  );
}

// 4. T-REX SUE (Tyrannosaur Skull & Teeth)
function TRexSkullMesh() {
  const groupRef = useRef<THREE.Group>(null);
  useFrame((_, delta) => {
    if (groupRef.current) groupRef.current.rotation.y += delta * 0.35;
  });

  return (
    <group ref={groupRef} scale={[0.75, 0.75, 0.75]}>
      <mesh position={[-0.2, 0.1, 0]}>
        <boxGeometry args={[0.9, 0.7, 0.8]} />
        <meshStandardMaterial color="#d4b996" roughness={0.6} />
      </mesh>
      <mesh position={[0.45, 0, 0]}>
        <boxGeometry args={[0.9, 0.5, 0.6]} />
        <meshStandardMaterial color="#c2a785" roughness={0.6} />
      </mesh>
      <mesh position={[0.05, 0.1, 0.41]}>
        <ringGeometry args={[0.1, 0.22, 12]} />
        <meshBasicMaterial color="#1c1917" side={THREE.DoubleSide} />
      </mesh>
      {[-0.1, 0.15, 0.4, 0.65].map((x, idx) => (
        <mesh key={idx} position={[x, -0.32, 0.2]} rotation={[Math.PI, 0, 0]}>
          <coneGeometry args={[0.05, 0.2, 4]} />
          <meshStandardMaterial color="#fef3c7" roughness={0.3} />
        </mesh>
      ))}
    </group>
  );
}

// 5. ÖTZI ICEMAN (Copper Axe & Flint Dagger)
function OtziAxeMesh() {
  const groupRef = useRef<THREE.Group>(null);
  useFrame((_, delta) => {
    if (groupRef.current) groupRef.current.rotation.y += delta * 0.4;
  });

  return (
    <group ref={groupRef} scale={[0.8, 0.8, 0.8]} rotation={[0.2, 0, 0.3]}>
      <mesh position={[0, -0.1, 0]}>
        <cylinderGeometry args={[0.06, 0.08, 1.8, 12]} />
        <meshStandardMaterial color="#854d0e" roughness={0.8} />
      </mesh>
      <mesh position={[0.3, 0.65, 0]} rotation={[0, 0, -Math.PI / 4]}>
        <boxGeometry args={[0.45, 0.25, 0.08]} />
        <meshStandardMaterial color="#ea580c" metalness={0.85} roughness={0.25} />
      </mesh>
      <mesh position={[0.08, 0.65, 0]}>
        <sphereGeometry args={[0.16, 12, 12]} />
        <meshStandardMaterial color="#292524" roughness={0.9} />
      </mesh>
    </group>
  );
}

// 6. ANTIKYTHERA MECHANISM (Concentric Bronze Gearing)
function AntikytheraMiniMesh() {
  const groupRef = useRef<THREE.Group>(null);
  const gearRef1 = useRef<THREE.Mesh>(null);
  const gearRef2 = useRef<THREE.Mesh>(null);

  useFrame((_, delta) => {
    if (groupRef.current) groupRef.current.rotation.y += delta * 0.25;
    if (gearRef1.current) gearRef1.current.rotation.z += delta * 1.2;
    if (gearRef2.current) gearRef2.current.rotation.z -= delta * 0.8;
  });

  return (
    <group ref={groupRef} scale={[0.85, 0.85, 0.85]}>
      <mesh ref={gearRef1}>
        <torusGeometry args={[0.8, 0.07, 12, 32]} />
        <meshStandardMaterial color="#d97706" metalness={0.9} roughness={0.25} />
      </mesh>
      <mesh ref={gearRef2} rotation={[0, 0, Math.PI / 4]}>
        <torusGeometry args={[0.45, 0.05, 12, 24]} />
        <meshStandardMaterial color="#b45309" metalness={0.9} roughness={0.25} />
      </mesh>
      <mesh>
        <cylinderGeometry args={[0.1, 0.1, 0.4, 16]} />
        <meshStandardMaterial color="#92400e" metalness={0.9} roughness={0.2} />
      </mesh>
    </group>
  );
}

// 7. ROSETTA STONE (Inscribed Granodiorite Slab)
function RosettaStoneMesh() {
  const groupRef = useRef<THREE.Group>(null);
  useFrame((_, delta) => {
    if (groupRef.current) groupRef.current.rotation.y += delta * 0.35;
  });

  return (
    <group ref={groupRef} scale={[0.85, 0.85, 0.85]} rotation={[0.15, 0.2, 0]}>
      <mesh>
        <boxGeometry args={[1.2, 1.6, 0.18]} />
        <meshStandardMaterial color="#292524" roughness={0.85} metalness={0.2} />
      </mesh>
      {[-0.4, 0, 0.4].map((y, idx) => (
        <group key={idx} position={[0, y, 0.1]}>
          <mesh>
            <planeGeometry args={[0.95, 0.24]} />
            <meshBasicMaterial
              color={idx === 0 ? '#a8a29e' : idx === 1 ? '#d6d3d1' : '#f5f5f4'}
              transparent
              opacity={0.35}
            />
          </mesh>
        </group>
      ))}
    </group>
  );
}

interface MiniSpecimen3DProps {
  id: string;
}

export function MiniSpecimen3D({ id }: MiniSpecimen3DProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [isNearViewport, setIsNearViewport] = useState(false);

  // Only allocate a live WebGL context while the card is near the viewport
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        setIsNearViewport(entry.isIntersecting);
      },
      { rootMargin: '200px 0px' }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const renderGLBWithFallback = (url: string, scale: number, fallback: React.ReactNode) => (
    <ModelErrorBoundary resetKey={url} fallback={fallback}>
      <Suspense fallback={fallback}>
        <GLBSpecimenMesh url={url} scale={scale} />
      </Suspense>
    </ModelErrorBoundary>
  );

  const renderMesh = () => {
    switch (id) {
      case 'trilobite-paradoxides':
        return renderGLBWithFallback('/models/trilobite.glb', 1.1, <TrilobiteMesh />);
      case 'stromatolite-pilbara':
        return renderGLBWithFallback('/models/stromatolite.glb', 1.0, <StromatoliteMesh />);
      case 'archaeopteryx-london':
        return renderGLBWithFallback('/models/archaeopteryx.glb', 1.1, <ArchaeopteryxMesh />);
      case 'trex-sue':
        return renderGLBWithFallback('/models/trex-skull.glb', 1.1, <TRexSkullMesh />);
      case 'otzi-iceman':
        return <OtziAxeMesh />;
      case 'antikythera-mechanism':
        return <AntikytheraMiniMesh />;
      case 'rosetta-stone':
        return renderGLBWithFallback('/models/rosetta-stone.glb', 1.0, <RosettaStoneMesh />);
      default:
        return <AntikytheraMiniMesh />;
    }
  };

  return (
    <div
      ref={containerRef}
      className="w-full h-44 relative bg-[#f8f9fa] border-b border-neutral-200 overflow-hidden cursor-grab active:cursor-grabbing group/canvas"
    >
      {isNearViewport ? (
        <Canvas
          camera={{ position: [0, 0, 3.2], fov: 45 }}
          gl={{ alpha: true, antialias: true, powerPreference: 'low-power' }}
          dpr={[1, 1.15]}
        >
          <ambientLight intensity={1.8} color="#ffffff" />
          <directionalLight position={[4, 6, 4]} intensity={3.2} color="#fffcf5" />
          <directionalLight position={[-4, -3, -3]} intensity={1.4} color="#e0f2fe" />
          <Float speed={1.2} rotationIntensity={0.15} floatIntensity={0.25}>
            {renderMesh()}
          </Float>
          <OrbitControls
            enableZoom={false}
            enablePan={false}
            enableDamping={true}
            autoRotate={true}
            autoRotateSpeed={1.0}
            dampingFactor={0.06}
          />
        </Canvas>
      ) : (
        <div className="w-full h-full flex items-center justify-center bg-[#f8f9fa] text-neutral-400 font-mono text-[10px] uppercase tracking-widest">
          <span>3D Specimen Standby</span>
        </div>
      )}
      <div className="absolute bottom-4 left-4 font-mono text-[11px] font-bold uppercase tracking-wider text-[#0E0E0E] bg-[#F2EDE4] px-3 py-1.5 border-2 border-[#0E0E0E] shadow-[2px_2px_0px_#0E0E0E] pointer-events-none">
        <span>Drag to rotate</span>
      </div>
    </div>
  );
}
