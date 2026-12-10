import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { ArrowRight, ShoppingBag, MessageCircle, Clock, Sparkles } from 'lucide-react';
import type { SeasonalSectionConfig, SeasonalSectionContent, SeasonalItem } from '../../config/seasonalSections';

interface SeasonalPromoBannerProps {
  section: SeasonalSectionConfig;
  content: SeasonalSectionContent;
  onExploreSection?: (sectionKey: string) => void;
  onRequestQuote?: (item: SeasonalItem) => void;
  onAddToCart?: (item: SeasonalItem) => void;
  onClickImage?: (image: string, title?: string) => void;
  className?: string;
}

export const SeasonalPromoBanner: React.FC<SeasonalPromoBannerProps> = ({
  section,
  content,
  onExploreSection,
  onRequestQuote,
  onAddToCart,
  onClickImage,
  className = ''
}) => {
  const { accent, isQuoteBased } = section;
  const items = content.items && content.items.length > 0 ? content.items : section.defaultContent.items;

  // Countdown timer calculation if countdownDate exists
  const [timeLeft, setTimeLeft] = useState<{ days: number; hours: number; minutes: number; seconds: number } | null>(null);

  useEffect(() => {
    if (!content.countdownDate) {
      setTimeLeft(null);
      return;
    }

    const target = new Date(content.countdownDate).getTime();
    if (isNaN(target)) {
      setTimeLeft(null);
      return;
    }

    const updateTimer = () => {
      const now = Date.now();
      const diff = Math.max(0, target - now);
      const days = Math.floor(diff / (1000 * 60 * 60 * 24));
      const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
      const minutes = Math.floor((diff / (1000 * 60)) % 60);
      const seconds = Math.floor((diff / 1000) % 60);
      setTimeLeft({ days, hours, minutes, seconds });
    };

    updateTimer();
    const interval = setInterval(updateTimer, 1000);
    return () => clearInterval(interval);
  }, [content.countdownDate]);

  return (
    <section
      aria-label={`${section.label} Showcase`}
      className={`relative w-full overflow-hidden rounded-[2rem] md:rounded-[3rem] border p-6 sm:p-10 md:p-14 my-8 md:my-14 text-white shadow-2xl transition-all ${className}`}
      style={{
        background: accent.bgGradient,
        borderColor: accent.borderAccent
      }}
    >
      {/* Background ambient light */}
      <div 
        className="absolute -top-32 -right-32 w-96 h-96 rounded-full blur-3xl opacity-25 pointer-events-none"
        style={{ background: accent.primary }}
      />
      <div 
        className="absolute -bottom-32 -left-32 w-96 h-96 rounded-full blur-3xl opacity-20 pointer-events-none"
        style={{ background: accent.secondary || accent.primary }}
      />

      {/* Top Tag & Optional Countdown */}
      <div className="relative z-10 flex flex-wrap items-center justify-between gap-4 mb-6 md:mb-8">
        <div className="flex items-center gap-2">
          <span
            className="px-3.5 py-1 rounded-full text-[10px] md:text-xs font-headline font-black uppercase tracking-widest border"
            style={{
              backgroundColor: 'rgba(0, 0, 0, 0.45)',
              borderColor: accent.borderAccent,
              color: accent.textAccent
            }}
          >
            {section.shortLabel} Showcase
          </span>
          {isQuoteBased && (
            <span className="px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-white/10 text-neutral-300">
              Direct Concierge Quote
            </span>
          )}
        </div>

        {timeLeft && (
          <div className="flex items-center gap-2 bg-black/60 border border-white/10 backdrop-blur-md px-3.5 py-1.5 rounded-2xl">
            <Clock size={13} style={{ color: accent.textAccent }} />
            <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-400">Ends in:</span>
            <div className="flex items-center gap-1.5 text-xs font-headline font-black text-white">
              <span>{timeLeft.days}d</span>:
              <span>{String(timeLeft.hours).padStart(2, '0')}h</span>:
              <span>{String(timeLeft.minutes).padStart(2, '0')}m</span>:
              <span style={{ color: accent.textAccent }}>{String(timeLeft.seconds).padStart(2, '0')}s</span>
            </div>
          </div>
        )}
      </div>

      {/* Headline & Subtitle */}
      <div className="relative z-10 max-w-3xl mb-8 md:mb-12">
        <h2 className="text-3xl sm:text-4xl md:text-5xl font-headline font-black uppercase tracking-tight leading-tight text-white mb-3">
          {content.headline || section.defaultContent.headline}
        </h2>
        <p className="text-sm md:text-base text-neutral-300 leading-relaxed font-sans max-w-2xl">
          {content.subtitle || section.defaultContent.subtitle}
        </p>
      </div>

      {/* Items Showcase Grid */}
      <div className="relative z-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 md:gap-6 mb-8">
        {items.map((item, idx) => (
          <motion.div
            key={item.id || idx}
            initial={{ opacity: 0, y: 15 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.4, delay: idx * 0.08 }}
            className="group bg-black/40 backdrop-blur-md rounded-2xl md:rounded-3xl p-4 sm:p-5 border border-white/10 hover:border-white/20 transition-all flex flex-col justify-between"
          >
            {/* Image Box */}
            <div
              className="relative aspect-[4/3] rounded-xl md:rounded-2xl overflow-hidden bg-neutral-900 border border-white/5 mb-4 cursor-zoom-in"
              onClick={() => onClickImage?.(item.image, item.title)}
            >
              <img
                src={(item.image && item.image.trim()) ? item.image.trim() : '/logo.png'}
                alt={item.title}
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
              />
              {item.badge && (
                <div 
                  className="absolute top-3 left-3 px-2.5 py-0.5 rounded-lg text-[9px] font-black uppercase tracking-wider backdrop-blur-md"
                  style={{
                    backgroundColor: item.badgeVariant === 'sale' ? '#dc2626' : 'rgba(0,0,0,0.75)',
                    color: '#ffffff'
                  }}
                >
                  {item.badge}
                </div>
              )}
            </div>

            {/* Info */}
            <div className="space-y-2 mb-4 flex-1">
              <h3 className="font-headline font-black text-sm md:text-base uppercase tracking-tight text-white group-hover:text-neutral-200 transition-colors">
                {item.title}
              </h3>
              <p className="text-xs text-neutral-400 line-clamp-2 leading-relaxed">
                {item.description}
              </p>
            </div>

            {/* Price / Quote CTA */}
            <div className="pt-3 border-t border-white/10 flex items-center justify-between gap-3">
              {isQuoteBased ? (
                <>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-400">
                    Quote on Spec
                  </span>
                  <button
                    type="button"
                    onClick={() => onRequestQuote?.(item)}
                    className="px-4 py-2 rounded-xl font-headline font-black text-[10px] uppercase tracking-wider text-white transition-all shadow-md flex items-center gap-1.5 cursor-pointer hover:opacity-90 active:scale-95"
                    style={{ backgroundColor: accent.primary }}
                  >
                    <MessageCircle size={13} />
                    <span>Request Quote</span>
                  </button>
                </>
              ) : (
                <>
                  <div className="flex flex-col">
                    {item.wasPrice && (
                      <span className="text-[10px] line-through text-neutral-400">
                        {item.wasPrice}
                      </span>
                    )}
                    <span 
                      className="text-sm md:text-base font-headline font-black"
                      style={{ color: accent.textAccent }}
                    >
                      {item.price || 'K250'}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      if (onAddToCart) onAddToCart(item);
                      else onExploreSection?.(section.key);
                    }}
                    className="px-4 py-2 rounded-xl bg-white hover:bg-neutral-100 text-black font-headline font-black text-[10px] uppercase tracking-wider transition-all flex items-center gap-1.5 shadow-sm active:scale-95 cursor-pointer"
                  >
                    <ShoppingBag size={13} />
                    <span>View / Order</span>
                  </button>
                </>
              )}
            </div>
          </motion.div>
        ))}
      </div>

      {/* Bottom Action */}
      <div className="relative z-10 flex flex-col sm:flex-row items-center justify-between gap-4 pt-6 border-t border-white/10">
        <p className="text-xs text-neutral-400">
          Showing exclusive curated seasonal pieces for Lusaka.
        </p>
        <button
          type="button"
          onClick={() => onExploreSection?.(section.key)}
          className="flex items-center gap-2 font-headline font-black text-xs uppercase tracking-wider text-white hover:translate-x-1 transition-all cursor-pointer group"
          style={{ color: accent.textAccent }}
        >
          <span>View all in Catalogue</span>
          <ArrowRight size={14} className="group-hover:translate-x-1 transition-transform" />
        </button>
      </div>
    </section>
  );
};
