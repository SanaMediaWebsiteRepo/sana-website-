import React from 'react';
import { motion } from 'motion/react';

interface LogoProps {
  className?: string;
  size?: 'sm' | 'md' | 'lg';
  variant?: 'default' | 'light';
}

export const Logo = ({ className = "", size = 'md', variant = 'default' }: LogoProps) => {
  const sizes = {
    sm: { container: 'w-8 h-8', text: 'text-xs', dot: 'w-1 h-1' },
    md: { container: 'w-10 h-10 md:w-14 md:h-14', text: 'text-sm md:text-xl', dot: 'w-1.5 h-1.5 md:w-2 md:h-2' },
    lg: { container: 'w-16 h-16 md:w-20 md:h-20', text: 'text-xl md:text-2xl', dot: 'w-2 h-2 md:w-3 md:h-3' }
  };

  const currentSize = sizes[size];
  const isLight = variant === 'light';

  return (
    <div className={`flex items-center gap-3 md:gap-4 group cursor-pointer ${className}`}>
      <div className={`relative ${currentSize.container} flex items-center justify-center`}>
        {/* The "SM." Logo Box */}
        <motion.div 
          className={`absolute inset-0 rounded-xl md:rounded-2xl shadow-[0_10px_30px_rgba(0,0,0,0.04)] border rotate-12 group-hover:rotate-0 transition-transform duration-700 ${
            isLight ? 'bg-white/10 border-white/20' : 'bg-white border-black/[0.03]'
          }`}
        />
        <div className={`relative z-10 flex items-baseline font-headline font-bold tracking-tighter ${isLight ? 'text-white' : 'text-ink'}`}>
          <span className={currentSize.text}>SM</span>
          <span className={`${currentSize.dot} bg-primary-accent rounded-full ml-0.5 mb-1 md:mb-1.5`} />
        </div>
      </div>
      {/* "Sana Mart" in Cabinet Grotesk (--font-headline), dot in orange */}
      <span className={`font-headline font-bold text-xl md:text-3xl tracking-tighter uppercase ${isLight ? 'text-white' : 'text-ink'}`}>
        Sana Mart<span className="text-primary-accent">.</span>
      </span>
    </div>
  );
};
