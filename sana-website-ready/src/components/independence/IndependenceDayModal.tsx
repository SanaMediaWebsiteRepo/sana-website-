import React, { useEffect, useState, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, ShoppingBag, Sparkles, ArrowRight } from 'lucide-react';
import {
  getLusakaIndependenceDayInfo,
  hasSeenIndependenceDayModal,
  markIndependenceDayModalSeen,
  ZAMBIA_PALETTE
} from '../../config/independenceCampaign';

interface IndependenceDayModalProps {
  onShopNow?: () => void;
  className?: string;
}

// Lightweight celebratory confetti particle type
interface ConfettiParticle {
  id: number;
  x: number; // percentage across card
  delay: number; // seconds
  duration: number; // seconds
  color: string;
  size: number;
  rotation: number;
}

export const IndependenceDayModal: React.FC<IndependenceDayModalProps> = ({
  onShopNow,
  className = ''
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [dateInfo, setDateInfo] = useState(() => getLusakaIndependenceDayInfo());
  const modalRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLElement | null>(null);

  // Check URL testing override (?previewIndependence=1)
  const isPreview = typeof window !== 'undefined' && 
    new URLSearchParams(window.location.search).get('previewIndependence') === '1';

  // Generate lightweight confetti particles in Zambian flag colors
  const confettiParticles = useRef<ConfettiParticle[]>(
    Array.from({ length: 18 }, (_, i) => {
      const colors = [
        ZAMBIA_PALETTE.green,
        ZAMBIA_PALETTE.red,
        ZAMBIA_PALETTE.orange,
        '#ffffff',
        '#FFD700', // celebratory gold
      ];
      return {
        id: i,
        x: Math.floor((i / 18) * 94) + 3,
        delay: (i % 6) * 0.4,
        duration: 3 + (i % 4) * 0.8,
        color: colors[i % colors.length],
        size: 5 + (i % 3) * 3,
        rotation: (i * 35) % 360,
      };
    })
  ).current;

  // Evaluation & 1.5s delayed opening logic
  useEffect(() => {
    const info = getLusakaIndependenceDayInfo();
    setDateInfo(info);

    const shouldShow = isPreview || (info.isIndependenceDay && !hasSeenIndependenceDayModal(info.year));

    if (!shouldShow) return;

    // Save previous active element for accessibility focus restoration
    triggerRef.current = document.activeElement as HTMLElement;

    // Opens about 1.5 seconds after page load
    const timer = setTimeout(() => {
      setIsOpen(true);
    }, 1500);

    return () => clearTimeout(timer);
  }, [isPreview]);

  // Lock body scroll and manage focus trap while open
  useEffect(() => {
    if (!isOpen) return;

    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    // Focus first interactive control inside modal
    const focusTimer = setTimeout(() => {
      if (modalRef.current) {
        const focusable = modalRef.current.querySelectorAll<HTMLElement>(
          'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
        );
        if (focusable.length > 0) {
          focusable[0].focus();
        }
      }
    }, 50);

    // Keyboard handlers: Escape to close and Tab focus trapping
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        handleClose();
        return;
      }

      if (e.key === 'Tab' && modalRef.current) {
        const focusable = modalRef.current.querySelectorAll<HTMLElement>(
          'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
        );
        if (focusable.length === 0) return;

        const first = focusable[0];
        const last = focusable[focusable.length - 1];

        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = originalOverflow;
      window.removeEventListener('keydown', handleKeyDown);
      clearTimeout(focusTimer);
      if (triggerRef.current && typeof triggerRef.current.focus === 'function') {
        try {
          triggerRef.current.focus();
        } catch {
          // Ignore focus errors on unmounted triggers
        }
      }
    };
  }, [isOpen]);

  const handleClose = useCallback(() => {
    setIsOpen(false);
    // Only mark seen if not in explicit preview testing mode, or mark for this year
    if (!isPreview) {
      markIndependenceDayModalSeen(dateInfo.year);
    }
  }, [dateInfo.year, isPreview]);

  const handleShopClick = () => {
    handleClose();
    if (onShopNow) {
      onShopNow();
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="independence-modal-title"
          aria-describedby="independence-modal-desc"
          className="fixed inset-0 z-[9999] flex items-center justify-center p-4 sm:p-6 overflow-y-auto"
        >
          {/* Backdrop with click-to-close */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            onClick={handleClose}
            className="fixed inset-0 bg-black/75 backdrop-blur-md"
            aria-hidden="true"
          />

          {/* Modal Container */}
          <motion.div
            ref={modalRef}
            initial={{ opacity: 0, scale: 0.92, y: 24 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 16 }}
            transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
            className={`relative w-full max-w-lg bg-[#0c140e] text-white rounded-2xl sm:rounded-[2.5rem] border border-[#198A00]/30 shadow-[0_25px_60px_-15px_rgba(0,0,0,0.8),0_0_40px_rgba(25,138,0,0.2)] overflow-hidden p-5 sm:p-8 md:p-10 my-auto max-h-[92vh] overflow-y-auto ${className}`}
          >
            {/* Gentle Animated Zambian Flag-Color Stripe at Top */}
            <div
              className="absolute top-0 left-0 right-0 h-1.5 opacity-95 animate-stripe"
              style={{
                background: `linear-gradient(90deg, 
                  ${ZAMBIA_PALETTE.green} 0%, 
                  ${ZAMBIA_PALETTE.green} 65%, 
                  ${ZAMBIA_PALETTE.red} 65%, 
                  ${ZAMBIA_PALETTE.red} 76%, 
                  ${ZAMBIA_PALETTE.black} 76%, 
                  ${ZAMBIA_PALETTE.black} 87%, 
                  ${ZAMBIA_PALETTE.orange} 87%, 
                  ${ZAMBIA_PALETTE.orange} 100%
                )`
              }}
              aria-hidden="true"
            />

            {/* Ambient Background Glows */}
            <div
              className="absolute -top-24 -left-24 w-64 h-64 rounded-full pointer-events-none blur-[90px] opacity-25"
              style={{ backgroundColor: ZAMBIA_PALETTE.green }}
              aria-hidden="true"
            />
            <div
              className="absolute -bottom-24 -right-24 w-64 h-64 rounded-full pointer-events-none blur-[90px] opacity-25"
              style={{ backgroundColor: ZAMBIA_PALETTE.orange }}
              aria-hidden="true"
            />

            {/* Subtle Celebratory Floating Confetti (Respects prefers-reduced-motion) */}
            <div className="absolute inset-0 pointer-events-none overflow-hidden" aria-hidden="true">
              {confettiParticles.map((p) => (
                <div
                  key={p.id}
                  className="absolute rounded-sm opacity-60 confetti-bit"
                  style={{
                    left: `${p.x}%`,
                    top: `-10px`,
                    width: `${p.size}px`,
                    height: `${p.size * 0.7}px`,
                    backgroundColor: p.color,
                    transform: `rotate(${p.rotation}deg)`,
                    animation: `confettiFall ${p.duration}s ease-in-out infinite`,
                    animationDelay: `${p.delay}s`,
                  }}
                />
              ))}
            </div>

            {/* Close (X) Button */}
            <button
              type="button"
              onClick={handleClose}
              aria-label="Close dialog"
              className="absolute top-5 right-5 sm:top-6 sm:right-6 z-20 w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-white/10 hover:bg-white/20 active:scale-95 text-white/80 hover:text-white flex items-center justify-center transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-[#EF7D00] cursor-pointer"
            >
              <X size={18} aria-hidden="true" />
            </button>

            {/* Content Body */}
            <div className="relative z-10 text-center flex flex-col items-center">
              
              {/* Commemorative Tag & Crest */}
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/[0.08] border border-white/15 text-[11px] font-bold uppercase tracking-wider text-white/90 mb-4 sm:mb-5">
                <span className="w-2 h-2 rounded-full" style={{ backgroundColor: ZAMBIA_PALETTE.green }} />
                <span>24 October · {dateInfo.anniversaryOrdinal} Independence Anniversary</span>
              </div>

              {/* Festive Headline */}
              <h2
                id="independence-modal-title"
                className="font-headline font-black text-2xl sm:text-3xl md:text-4xl text-white uppercase tracking-tight leading-[1.05] mb-3"
              >
                Happy Independence Day, Zambia!
              </h2>

              {/* Short Warm Message from Sana Mart */}
              <p
                id="independence-modal-desc"
                className="text-white/80 text-sm sm:text-base font-medium leading-relaxed max-w-md mx-auto mb-6"
              >
                Warmest greetings from all of us at Sana Mart! Today we proudly celebrate{' '}
                <strong className="text-white font-bold">{dateInfo.anniversaryOrdinal} years</strong>{' '}
                of national unity, peace, and progress. Wishing every Zambian at home and in the diaspora a joyous 24 October.
              </p>

              {/* Offer Highlight Box (Zambian Flag Accent) */}
              <div className="w-full relative overflow-hidden rounded-2xl bg-white/[0.06] border border-[#198A00]/40 p-4 sm:p-5 mb-7 text-left shadow-inner">
                <div
                  className="absolute left-0 top-0 bottom-0 w-1.5"
                  style={{
                    background: `linear-gradient(to bottom, ${ZAMBIA_PALETTE.green}, ${ZAMBIA_PALETTE.orange})`
                  }}
                  aria-hidden="true"
                />
                <div className="pl-2">
                  <div className="flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wider text-[#EF7D00] mb-1">
                    <Sparkles size={13} className="text-[#EF7D00]" />
                    <span>Independence Day Special Offer</span>
                  </div>
                  <p className="text-white font-bold text-sm sm:text-base leading-snug">
                    Enjoy 15% off all Independence merch today only!
                  </p>
                  <p className="text-white/60 text-xs mt-1">
                    Branded tees, snapback caps, and ceramic collector mugs ready to order.
                  </p>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="w-full flex flex-col sm:flex-row items-center gap-3">
                <button
                  type="button"
                  onClick={handleShopClick}
                  className="w-full sm:flex-1 py-4 px-6 rounded-full font-bold text-xs sm:text-sm uppercase tracking-wider text-white flex items-center justify-center gap-2 active:scale-95 transition-all shadow-lg cursor-pointer hover:brightness-110 focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
                  style={{
                    backgroundColor: ZAMBIA_PALETTE.green,
                    boxShadow: '0 8px 24px -4px rgba(25, 138, 0, 0.45)'
                  }}
                >
                  <ShoppingBag size={17} />
                  <span>Shop Now</span>
                  <ArrowRight size={17} className="ml-0.5" />
                </button>

                <button
                  type="button"
                  onClick={handleClose}
                  className="w-full sm:w-auto py-3.5 px-6 rounded-full font-bold text-xs uppercase tracking-wider text-white/70 hover:text-white hover:bg-white/10 active:scale-95 transition-all border border-white/15 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
                >
                  Close
                </button>
              </div>

              {/* Preview badge indicator if testing */}
              {isPreview && (
                <div className="mt-4 text-[10px] font-mono tracking-wider uppercase text-[#EF7D00] bg-[#EF7D00]/10 px-2.5 py-0.5 rounded-full border border-[#EF7D00]/30">
                  Preview Mode Active (?previewIndependence=1)
                </div>
              )}
            </div>
          </motion.div>

          {/* Embedded Confetti & Reduced Motion CSS */}
          <style>{`
            @keyframes confettiFall {
              0% {
                transform: translateY(-10px) rotate(0deg);
                opacity: 0;
              }
              15% {
                opacity: 0.8;
              }
              80% {
                opacity: 0.6;
              }
              100% {
                transform: translateY(420px) rotate(720deg);
                opacity: 0;
              }
            }
            @media (prefers-reduced-motion: reduce) {
              .confetti-bit {
                display: none !important;
              }
            }
          `}</style>
        </div>
      )}
    </AnimatePresence>
  );
};
export default IndependenceDayModal;
