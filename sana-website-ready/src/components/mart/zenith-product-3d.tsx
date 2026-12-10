import React, { useRef, useState, Suspense } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import {
  Float,
  ContactShadows,
  Environment,
  PresentationControls,
} from "@react-three/drei";
import * as THREE from "three";
import { motion } from "motion/react";
import { Zap, Shield, Coffee, ShoppingCart } from "lucide-react";
import { useScroll, useTransform } from "motion/react";

function ObsidianBrewFlask({ color }: { color: string }) {
  const meshRef = useRef<THREE.Group>(null);
  const groupRef = useRef<THREE.Group>(null);
  const { scrollYProgress } = useScroll();
  const scrollRotation = useTransform(scrollYProgress, [0, 1], [0, Math.PI * 2]);

  useFrame((state) => {
    if (!meshRef.current || !groupRef.current) return;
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
  const [activeColor, setActiveColor] = useState(COLORS[0]);

  return (
    <div className="w-full max-w-[1700px] mx-auto py-section px-container">
      <div className="grid md:grid-cols-2 gap-12 md:gap-24 items-center bg-white rounded-[3rem] sm:rounded-[4rem] md:rounded-[5rem] border border-black/[0.02] overflow-hidden shadow-[0_40px_100px_rgba(0,0,0,0.05)]">
        
        {/* 3D Canvas — works on all screen sizes */}
        <div className="relative h-[420px] sm:h-[520px] md:h-[800px] w-full bg-gradient-to-br from-[#f8f8f8] to-white">
          <div className="absolute inset-0 z-10 pointer-events-none">
            <div className="absolute top-8 left-8 sm:top-12 sm:left-12">
              <span className="text-primary-accent/60 font-headline font-semibold uppercase tracking-[0.5em] text-[9px] sm:text-xs mb-1 sm:mb-2 block">
                Interactive View
              </span>
              <h3 className="text-ink font-headline font-bold text-xl sm:text-2xl md:text-4xl tracking-tighter uppercase">
                Obsidian Brew Flask
              </h3>
            </div>
            <div className="absolute bottom-8 left-8 sm:bottom-12 sm:left-12 flex gap-4">
              <div className="flex flex-col gap-1">
                <span className="text-ink/20 text-[8px] sm:text-[9px] font-black uppercase tracking-widest">
                  Drag to Rotate
                </span>
                <div className="w-16 sm:w-24 h-1 bg-black/5 rounded-full overflow-hidden">
                  <motion.div
                    animate={{ x: ["-100%", "100%"] }}
                    transition={{ duration: 3, repeat: Infinity, ease: "linear" }}
                    className="w-1/2 h-full bg-primary-accent/40"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Full 3D Canvas — no mobile fallback, works everywhere */}
          <div className="absolute inset-0 z-10">
            <Canvas
              shadows
              camera={{ position: [0, 0, 8], fov: 45 }}
              className="cursor-grab active:cursor-grabbing touch-none"
              dpr={[1, 2]}
              performance={{ min: 0.5 }}
            >
              <Suspense fallback={null}>
                <PresentationControls
                  global
                  snap
                  rotation={[0, 0.3, 0]}
                  polar={[-Math.PI / 3, Math.PI / 3]}
                  azimuth={[-Math.PI / 1.4, Math.PI / 1.4]}
                >
                  <ObsidianBrewFlask color={activeColor.value} />
                </PresentationControls>
                <Environment preset="city" />
                <ContactShadows
                  position={[0, -3.5, 0]}
                  opacity={0.4}
                  scale={20}
                  blur={2}
                  far={4.5}
                />
                <ambientLight intensity={0.5} />
                <spotLight
                  position={[10, 10, 10]}
                  angle={0.15}
                  penumbra={1}
                  shadow-mapSize={1024}
                  castShadow
                />
              </Suspense>
            </Canvas>
          </div>
        </div>

        {/* Configurator */}
        <div className="p-8 sm:p-12 md:p-16 lg:p-24 flex flex-col justify-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
          >
            <div className="flex items-center gap-4 mb-8">
              <div className="flex items-center justify-center">
                <Coffee className="text-primary-accent" size={24} />
              </div>
              <div>
                <span className="text-primary-accent/60 font-headline font-semibold uppercase tracking-[0.4em] text-[9px] sm:text-[10px]">
                  Thermal Mastery
                </span>
                <h4 className="text-ink font-headline font-bold text-base sm:text-xl uppercase tracking-tight">
                  Vessel Configuration
                </h4>
              </div>
            </div>

            <div className="mb-10 sm:mb-12">
              <span className="text-on-surface-variant font-headline font-semibold uppercase tracking-[0.3em] text-[10px] sm:text-[11px] mb-4 sm:mb-6 block">
                Select Core Finish
              </span>
              <div className="grid grid-cols-4 gap-2 sm:gap-4">
                {COLORS.map((color) => (
                  <button
                    key={color.name}
                    onClick={() => setActiveColor(color)}
                    className={`group relative flex flex-col items-center gap-2 sm:gap-4 p-2 sm:p-4 rounded-2xl sm:rounded-3xl border transition-all duration-500 ${
                      activeColor.name === color.name
                        ? "bg-white border-primary-accent shadow-[0_10px_30px_rgba(255,107,43,0.08)]"
                        : "bg-transparent border-black/[0.05] hover:border-black/[0.1]"
                    }`}
                  >
                    <div
                      className="w-7 h-7 sm:w-10 sm:h-10 rounded-full shadow-inner relative overflow-hidden"
                      style={{ backgroundColor: color.value }}
                    >
                      <div className="absolute inset-0 bg-gradient-to-tr from-black/20 to-white/20" />
                    </div>
                    <span
                      className={`text-[8px] sm:text-[9px] font-headline font-semibold uppercase tracking-widest text-center leading-tight ${
                        activeColor.name === color.name ? "text-ink" : "text-on-surface-variant"
                      }`}
                    >
                      {color.label}
                    </span>
                    {activeColor.name === color.name && (
                      <motion.div
                        layoutId="active-ring"
                        className="absolute inset-0 border-2 border-primary-accent rounded-2xl sm:rounded-3xl pointer-events-none"
                      />
                    )}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-6 sm:space-y-8 mb-12 sm:mb-16">
              <div className="flex items-start gap-4 sm:gap-6">
                <div className="flex items-center justify-center shrink-0 pt-1">
                  <Zap size={20} className="text-primary-accent" />
                </div>
                <div>
                  <h5 className="text-ink font-headline font-semibold text-xs sm:text-sm uppercase tracking-widest mb-1 sm:mb-2">
                    Thermal Retention
                  </h5>
                  <p className="text-on-surface-variant text-xs sm:text-sm leading-relaxed font-sans">
                    Advanced vacuum insulation maintaining optimal temperatures for 48+ hours<span className="text-primary-accent">.</span>
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-4 sm:gap-6">
                <div className="flex items-center justify-center shrink-0 pt-1">
                  <Shield size={20} className="text-primary-accent" />
                </div>
                <div>
                  <h5 className="text-ink font-headline font-semibold text-xs sm:text-sm uppercase tracking-widest mb-1 sm:mb-2">
                    Titanium Grade
                  </h5>
                  <p className="text-on-surface-variant text-xs sm:text-sm leading-relaxed font-sans">
                    Crafted from aerospace-grade titanium for extreme durability and lightweight feel<span className="text-primary-accent">.</span>
                  </p>
                </div>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-center gap-6 sm:gap-8 pt-6 sm:pt-8 border-t border-black/[0.05]">
              <div className="flex flex-col">
                <span className="text-on-surface-variant text-[10px] font-semibold uppercase tracking-widest mb-1">
                  Starting from
                </span>
                <span className="text-ink font-headline font-bold text-3xl sm:text-4xl tracking-tighter leading-none">
                  K1,550
                </span>
              </div>
              <button className="flex-1 w-full sm:w-auto premium-gradient-orange text-white px-8 sm:px-12 py-5 sm:py-6 rounded-full font-headline font-bold text-[10px] sm:text-xs uppercase tracking-[0.3em] transition-all flex items-center justify-center gap-3 sm:gap-4 shadow-[0_20px_40px_rgba(255,107,43,0.25)] hover:brightness-105">
                <ShoppingCart size={16} /> Add to Fleet
              </button>
            </div>
          </motion.div>
        </div>
      </div>
    </div>
  );
}
