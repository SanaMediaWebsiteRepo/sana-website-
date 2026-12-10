"use client";

import React, { useRef, useState, Suspense } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import {
  Float,
  ContactShadows,
  Environment,
  PresentationControls,
} from "@react-three/drei";
import * as THREE from "three";
import { motion, useScroll, useTransform } from "motion/react";
import { Zap, Shield, Coffee, ShoppingCart } from "lucide-react";

function ObsidianBrewFlask({ color, onReady }: { color: string; onReady: () => void }) {
  const meshRef = useRef<THREE.Group>(null);
  const groupRef = useRef<THREE.Group>(null);
  const { scrollYProgress } = useScroll();
  const scrollRotation = useTransform(scrollYProgress, [0, 1], [0, Math.PI * 2]);
  const hasCalledReady = useRef(false);

  useFrame((state) => {
    if (!meshRef.current || !groupRef.current) return;
    
    // Call onReady on first actual frame render
    if (!hasCalledReady.current) {
      hasCalledReady.current = true;
      onReady();
    }

    const t = state.clock.getElapsedTime();
    const autoRotation = Math.sin(t / 4) / 4;
    const mouseX = (state.mouse.x * Math.PI) / 10;
    const mouseY = (state.mouse.y * Math.PI) / 10;
    meshRef.current.rotation.y = autoRotation + mouseX;
    meshRef.current.rotation.x = -mouseY;
    groupRef.current.rotation.y = scrollRotation.get() * 0.5;
  });

  return (
    <group ref={groupRef}>
      <Float speed={2} rotationIntensity={0.5} floatIntensity={0.5}>
        <group ref={meshRef} scale={1.2}>
          <mesh castShadow receiveShadow position={[0, -0.5, 0]}>
            <cylinderGeometry args={[1, 1.2, 4, 64]} />
            <meshStandardMaterial color={color} roughness={0.1} metalness={0.8} />
          </mesh>
          <mesh castShadow receiveShadow position={[0, 1.8, 0]}>
            <cylinderGeometry args={[0.8, 1, 0.8, 64]} />
            <meshStandardMaterial color="#333333" roughness={0.2} metalness={0.9} />
          </mesh>
          <mesh position={[0, 1.6, 0]}>
            <torusGeometry args={[0.9, 0.05, 16, 100]} />
            <meshStandardMaterial color="#ff6b2b" emissive="#ff6b2b" emissiveIntensity={0.5} />
          </mesh>
          <mesh position={[0, -2.5, 0]}>
            <cylinderGeometry args={[1.2, 1.1, 0.2, 64]} />
            <meshStandardMaterial color="#222222" roughness={0.5} />
          </mesh>
          <pointLight position={[0, 0, 2]} intensity={1} color={color} />
        </group>
      </Float>
    </group>
  );
}

const COLORS = [
  { name: "Obsidian Black", value: "#1a1a1a", label: "Stealth" },
  { name: "Titanium Silver", value: "#8e8e93", label: "Aerospace" },
  { name: "Starlight Gold", value: "#d4af37", label: "Premium" },
  { name: "Deep Sea Blue", value: "#003366", label: "Deep Sea" },
];

export function ZenithProduct3D() {
  const [canvasReady, setCanvasReady] = useState(false);
  const [sceneReady, setSceneReady] = useState(false);
  const [activeColor, setActiveColor] = useState(COLORS[0]);

  return (
    <div className="w-full">
      <div className="relative grid md:grid-cols-2 items-stretch bg-[#f8f8f8] overflow-hidden">
        
        {/* Full-width overlay covering both columns until scene ready */}
        <div
          className="absolute inset-0 z-30 bg-[#f8f8f8] flex flex-col items-center justify-center gap-4 transition-opacity duration-700"
          style={{ opacity: canvasReady ? 0 : 1, pointerEvents: canvasReady ? 'none' : 'auto' }}
        >
          <div className="w-8 h-8 rounded-full border-2 border-black/10 border-t-[#FF5C2F] animate-spin" />
          <span className="text-[9px] font-black uppercase tracking-[0.3em] text-black/30">Loading</span>
        </div>

        {/* 3D Canvas */}
        <div className="relative h-[320px] sm:h-[440px] md:h-[560px] w-full bg-[#f8f8f8] group/canvas">

          <div className="absolute inset-0 z-10 pointer-events-none">
            <div className="absolute top-6 left-6 md:top-12 md:left-12">
              <span className="text-primary-accent/60 font-headline font-semibold uppercase tracking-[0.4em] text-[9px] md:text-xs mb-1 block">
                Interactive View
              </span>
              <h3 className="text-ink font-headline font-bold text-xl sm:text-2xl md:text-4xl tracking-tighter uppercase">
                Obsidian Brew Flask
              </h3>
            </div>
            <div className="absolute bottom-6 right-6 md:bottom-12 md:right-12 opacity-40 group-hover/canvas:opacity-100 transition-opacity">
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-headline font-bold uppercase tracking-widest text-ink/40">360° Interaction</span>
              </div>
            </div>
          </div>

          <div className="absolute inset-0 z-10">
            <Canvas
              onCreated={() => setCanvasReady(true)}
              shadows
              camera={{ position: [0, 0, 8], fov: 45 }}
              className="cursor-grab active:cursor-grabbing touch-none"
              dpr={[1, 1]}
              performance={{ min: 0.3 }}
              frameloop="demand"
            >
              <Suspense fallback={null}>
                <PresentationControls
                  global
                  snap
                  rotation={[0, 0.3, 0]}
                  polar={[-Math.PI / 4, Math.PI / 4]}
                  azimuth={[-Math.PI / 1.5, Math.PI / 1.5]}
                >
                  <ObsidianBrewFlask color={activeColor.value} onReady={() => setSceneReady(true)} />
                </PresentationControls>
                <Environment preset="city" />
                <ContactShadows
                  position={[0, -3.5, 0]}
                  opacity={0.3}
                  scale={15}
                  blur={2.5}
                  far={4.5}
                />
                <ambientLight intensity={0.4} />
                <spotLight
                  position={[10, 10, 10]}
                  angle={0.15}
                  penumbra={1}
                  castShadow
                  intensity={1.5}
                />
              </Suspense>
            </Canvas>
          </div>
        </div>

        {/* Configurator — keep exactly as is, just copy the existing configurator div here unchanged */}
        <div className="p-6 sm:p-12 md:p-16 lg:p-24 flex flex-col justify-center text-ink border-t md:border-t-0 md:border-l border-black/[0.03]">
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.8, ease: [0.21, 1.02, 0.73, 0.99] }}
          >
            <div className="flex items-center gap-4 mb-8">
              <div className="flex items-center justify-center">
                <Coffee className="text-primary-accent" size={24} />
              </div>
              <div>
                <span className="text-primary-accent/60 font-headline font-semibold uppercase tracking-[0.4em] text-[9px] md:text-[10px]">
                  Thermal Mastery
                </span>
                <h4 className="font-headline font-bold text-lg md:text-xl uppercase tracking-tight">
                  Vessel Configuration
                </h4>
              </div>
            </div>

            <div className="mb-10">
              <span className="text-muted-foreground font-headline font-semibold uppercase tracking-[0.3em] text-[10px] md:text-[11px] mb-6 block">
                Select Finish
              </span>
              <div className="grid grid-cols-4 gap-2 md:gap-4">
                {COLORS.map((color) => (
                  <button
                    key={color.name}
                    onClick={() => setActiveColor(color)}
                    className={`group relative flex flex-col items-center gap-3 p-3 md:p-4 rounded-2xl md:rounded-3xl border transition-all duration-500 ${
                      activeColor.name === color.name
                        ? "bg-white border-primary-accent/50 shadow-lg"
                        : "bg-surface-low border-black/[0.03] hover:border-black/[0.1]"
                    }`}
                  >
                    <div
                      className="w-8 h-8 md:w-10 md:h-10 rounded-full shadow-inner relative overflow-hidden"
                      style={{ backgroundColor: color.value }}
                    />
                    <span className="text-[8px] md:text-[9px] font-headline font-semibold uppercase tracking-widest text-center leading-tight">
                      {color.label}
                    </span>
                    {activeColor.name === color.name && (
                      <motion.div layoutId="active-nav" className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-1 h-1 bg-primary-accent rounded-full" />
                    )}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-6 md:space-y-8 mb-12">
              <div className="flex items-start gap-4 md:gap-6">
                <div className="flex items-center justify-center shrink-0 pt-1">
                  <Zap size={20} className="text-primary-accent" />
                </div>
                <div>
                  <h5 className="font-headline font-semibold text-xs md:text-sm uppercase tracking-[0.1em] mb-1">
                    Thermal Retention
                  </h5>
                  <p className="text-muted-foreground text-[13px] md:text-sm leading-relaxed">
                    Advanced vacuum insulation technology maintaining peak temperatures for over 48 hours.
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-4 md:gap-6">
                <div className="flex items-center justify-center shrink-0 pt-1">
                  <Shield size={20} className="text-primary-accent" />
                </div>
                <div>
                  <h5 className="font-headline font-semibold text-xs md:text-sm uppercase tracking-[0.1em] mb-1">
                    Titanium Build
                  </h5>
                  <p className="text-muted-foreground text-[13px] md:text-sm leading-relaxed">
                    Ultra-light aerospace-grade titanium body designed for extreme resilience.
                  </p>
                </div>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-6 pt-8 border-t border-black/[0.05]">
              <div className="flex flex-col">
                <span className="text-muted-foreground text-[9px] font-semibold uppercase tracking-widest block mb-1">
                  Investment
                </span>
                <span className="font-headline font-bold text-3xl md:text-4xl tracking-tighter leading-none">
                  K1,550
                </span>
              </div>
              <button className="flex-1 bg-ink text-white px-8 md:px-12 py-4 md:py-6 rounded-full font-headline font-bold text-[10px] md:text-xs uppercase tracking-[0.3em] flex items-center justify-center gap-4 shadow-xl active:scale-95 transition-all group">
                <ShoppingCart size={16} className="group-hover:scale-110 transition-transform" /> Add to Fleet
              </button>
            </div>
          </motion.div>
        </div>
      </div>
    </div>
  );
}
