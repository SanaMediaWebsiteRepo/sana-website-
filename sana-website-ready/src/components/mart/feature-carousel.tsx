import React, { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  CommandFreeIcons,
  GlobalSearchIcon,
  SmartPhone01Icon,
  CheckmarkCircle01Icon,
  DashboardSquare01Icon,
  MagicWandIcon,
} from "@hugeicons/core-free-icons";
import { cn } from "../../lib/utils";
import { HugeiconsIcon } from "@hugeicons/react";

const FEATURES = [
  {
    id: "logistics",
    label: "Performance First",
    icon: CommandFreeIcons,
    image: "https://images.unsplash.com/photo-1586528116311-ad8dd3c8310d?q=80&w=1200",
    description: "Scalable supply solutions for the modern enterprise.",
  },
  {
    id: "lusaka",
    label: "Future Ready",
    icon: GlobalSearchIcon,
    image: "https://images.unsplash.com/photo-1449824913935-59a10b8d2000?q=80&w=1200",
    description: "The finest selection of tech and lifestyle essentials.",
  },
  {
    id: "tech",
    label: "Innovation First",
    icon: SmartPhone01Icon,
    image: "https://images.unsplash.com/photo-1519389950473-47ba0277781c?q=80&w=1200",
    description: "Hardware and software for the modern era.",
  },
  {
    id: "audio",
    label: "Sound Mastery",
    icon: CheckmarkCircle01Icon,
    image: "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?q=80&w=1200",
    description: "Immersive audio experiences from leading brands.",
  },
  {
    id: "enterprise",
    label: "Digital Excellence",
    icon: DashboardSquare01Icon,
    image: "https://images.unsplash.com/photo-1460925895917-afdab827c52f?q=80&w=1200",
    description: "Solutions tailored for high-performance business growth.",
  },
  {
    id: "support",
    label: "Marketing Redefined",
    icon: MagicWandIcon,
    image: "https://images.unsplash.com/photo-1531482615713-2afd69097998?q=80&w=1200",
    description: "Dedicated assistance for all your technical needs.",
  },
];

const AUTO_PLAY_INTERVAL = 4000;
const ITEM_HEIGHT = 65;

const wrap = (min: number, max: number, v: number) => {
  const rangeSize = max - min;
  return ((((v - min) % rangeSize) + rangeSize) % rangeSize) + min;
};

export function FeatureCarousel() {
  const [step, setStep] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  const currentIndex =
    ((step % FEATURES.length) + FEATURES.length) % FEATURES.length;

  const nextStep = useCallback(() => {
    setStep((prev) => prev + 1);
  }, []);

  const handleChipClick = (index: number) => {
    const diff = (index - currentIndex + FEATURES.length) % FEATURES.length;
    if (diff > 0) setStep((s) => s + diff);
  };

  useEffect(() => {
    if (isPaused) return;
    const interval = setInterval(nextStep, AUTO_PLAY_INTERVAL);
    return () => clearInterval(interval);
  }, [nextStep, isPaused]);

  const getCardStatus = (index: number) => {
    const diff = index - currentIndex;
    const len = FEATURES.length;

    let normalizedDiff = diff;
    if (diff > len / 2) normalizedDiff -= len;
    if (diff < -len / 2) normalizedDiff += len;

    if (normalizedDiff === 0) return "active";
    if (normalizedDiff === -1) return "prev";
    if (normalizedDiff === 1) return "next";
    return "hidden";
  };

  return (
    <div className="w-full max-w-[1700px] mx-auto p-4 sm:p-6 md:p-8">
      <div className="relative overflow-hidden rounded-[2rem] sm:rounded-[2.5rem] md:rounded-[3rem] lg:rounded-[4rem] flex flex-col md:flex-row min-h-[500px] sm:min-h-[550px] md:min-h-[600px] lg:aspect-video border border-black/[0.03] bg-surface-low shadow-[0_40px_100px_rgba(0,0,0,0.03)]">
        <div className="w-full md:w-[40%] min-h-[300px] sm:min-h-[350px] md:min-h-[400px] md:h-full relative z-30 flex flex-col items-start justify-center overflow-hidden px-6 md:px-16 lg:pl-16 bg-primary-accent/[0.03] lg:bg-primary-accent/[0.05]">
          <div className="absolute inset-x-0 top-0 h-12 md:h-20 lg:h-16 bg-gradient-to-b from-surface-low via-surface-low/80 to-transparent z-40" />
          <div className="absolute inset-x-0 bottom-0 h-12 md:h-20 lg:h-16 bg-gradient-to-t from-surface-low via-surface-low/80 to-transparent z-40" />
          <div className="relative w-full h-full flex items-center justify-center md:justify-start z-20">
            {FEATURES.map((feature, index) => {
              const isActive = index === currentIndex;
              const distance = index - currentIndex;
              const wrappedDistance = wrap(
                -(FEATURES.length / 2),
                FEATURES.length / 2,
                distance
              );

              return (
                <motion.div
                  key={feature.id}
                  style={{
                    height: ITEM_HEIGHT,
                    width: "fit-content",
                  }}
                  animate={{
                    y: wrappedDistance * ITEM_HEIGHT,
                    opacity: 1 - Math.abs(wrappedDistance) * 0.25,
                  }}
                  transition={{
                    type: "spring",
                    stiffness: 90,
                    damping: 22,
                    mass: 1,
                  }}
                  className="absolute flex items-center justify-start"
                >
                  <button
                    onClick={() => handleChipClick(index)}
                    onMouseEnter={() => setIsPaused(true)}
                    onMouseLeave={() => setIsPaused(false)}
                    className={cn(
                      "relative flex items-center gap-4 px-6 md:px-10 lg:px-8 py-3.5 md:py-5 lg:py-4 rounded-full transition-all duration-700 text-left group border",
                      isActive
                        ? "bg-primary-accent text-white border-primary-accent z-10 shadow-[0_10px_30px_rgba(255,107,43,0.2)]"
                        : "bg-transparent text-ink/40 border-black/[0.05] hover:border-black/[0.1] hover:text-ink"
                    )}
                  >
                    <div
                      className={cn(
                        "flex items-center justify-center transition-colors duration-500",
                        isActive ? "text-white" : "text-primary-accent/60"
                      )}
                    >
                      <HugeiconsIcon
                        icon={feature.icon}
                        size={18}
                        strokeWidth={2}
                      />
                    </div>

                    <span className="font-headline font-black text-sm md:text-[15px] tracking-tight whitespace-nowrap uppercase">
                      {feature.label}
                    </span>
                  </button>
                </motion.div>
              );
            })}
          </div>
        </div>

        <div 
          className="flex-1 min-h-[400px] md:min-h-[600px] lg:h-full relative bg-surface-container/20 flex items-center justify-center py-12 md:py-24 lg:py-16 px-4 md:px-12 lg:px-10 overflow-hidden border-t md:border-t-0 md:border-l border-black/[0.03]"
          onMouseEnter={() => setIsPaused(true)}
          onMouseLeave={() => setIsPaused(false)}
        >
          <div className="relative w-full max-w-[320px] md:max-w-[420px] aspect-[4/5] flex items-center justify-center">
            {FEATURES.map((feature, index) => {
              const status = getCardStatus(index);
              const isActive = status === "active";
              const isPrev = status === "prev";
              const isNext = status === "next";

              return (
                <motion.div
                  key={feature.id}
                  initial={false}
                  animate={{
                    x: isActive ? 0 : isPrev ? -100 : isNext ? 100 : 0,
                    scale: isActive ? 1 : isPrev || isNext ? 0.85 : 0.7,
                    opacity: isActive ? 1 : isPrev || isNext ? 0.4 : 0,
                    rotate: isPrev ? -3 : isNext ? 3 : 0,
                    zIndex: isActive ? 20 : isPrev || isNext ? 10 : 0,
                    pointerEvents: isActive ? "auto" : "none",
                  }}
                  transition={{
                    type: "spring",
                    stiffness: 260,
                    damping: 25,
                    mass: 0.8,
                  }}
                  className="absolute inset-0 rounded-[2rem] md:rounded-[2.8rem] overflow-hidden border-4 md:border-8 border-surface bg-surface origin-center"
                >
                  {feature.image && feature.image.trim() !== '' && (
                    <img
                      src={feature.image.trim()}
                      alt={feature.label}
                      className={cn(
                        "w-full h-full object-cover transition-all duration-700",
                        isActive
                          ? "grayscale-0 blur-0"
                          : "grayscale blur-[2px] brightness-75"
                      )}
                    />
                  )}

                  <AnimatePresence>
                    {isActive && (
                      <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: 10 }}
                        className="absolute inset-x-0 bottom-0 p-10 pt-32 bg-gradient-to-t from-black/90 via-black/40 to-transparent flex flex-col justify-end pointer-events-none"
                      >
                        <div className="bg-primary-accent text-black px-4 py-1.5 rounded-full text-xs font-headline font-black uppercase tracking-[0.2em] w-fit shadow-lg mb-3 border border-white/10">
                          {feature.label}
                        </div>
                        <p className="text-white font-headline font-black text-xl md:text-2xl leading-tight drop-shadow-md tracking-tight uppercase">
                          {feature.description}
                        </p>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  <div
                    className={cn(
                      "absolute top-8 left-8 flex items-center gap-3 transition-opacity duration-300",
                      isActive ? "opacity-100" : "opacity-0"
                    )}
                  >
                    <div className="w-2 h-2 rounded-full bg-primary-accent shadow-[0_0_10px_rgba(255,107,43,0.5)]" />
                    <span className="text-white/80 text-xs font-headline font-black uppercase tracking-[0.3em]">
                      Sana Media Active
                    </span>
                  </div>
                </motion.div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
