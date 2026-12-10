import React, { useEffect, useState, useRef, useMemo, useCallback } from 'react';
import { motion, useScroll, useTransform, AnimatePresence, useSpring } from 'motion/react';
import { LimelightNav, NavItem } from '@/src/components/ui/limelight-nav';
import { Home, Layers, ShoppingBag, Phone, Search, X, TrendingUp, Lock, Mail, Database, CheckCircle2, AlertCircle, RefreshCw } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Logo } from '@/src/components/ui/Logo';

import { supabase, isSupabaseConfigured } from '@/src/lib/supabase';
import { trackEvent } from '../lib/analytics';
import { AnnouncementBar } from '@/src/components/independence/AnnouncementBar';
import { INDEPENDENCE_CAMPAIGN_CONFIG } from '@/src/config/independenceCampaign';

// ============================================================================
// INDEPENDENCE CAMPAIGN CONFIGURATION (ZAMBIA INDEPENDENCE DAY - 24 OCTOBER)
// Edit startDate and endDate below to configure the campaign window.
// Evaluated automatically in Africa/Lusaka timezone (CAT, UTC+2).
// ============================================================================
export { INDEPENDENCE_CAMPAIGN_CONFIG };

function LiquidBlob({ color = "#ff1493", secondaryColor = "#ff69b4", size = 500, blur = 80, speed = 8, opacity = 0.25 }: { color?: string; secondaryColor?: string; size?: number; blur?: number; speed?: number; opacity?: number }) {
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const handleResize = () => {
      setIsMobile(window.innerWidth < 1180);
    };
    handleResize(); // run on mount
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const currentSize = isMobile ? size * 0.55 : size;
  const currentBlur = isMobile ? blur * 0.6 : blur;

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden">
      <motion.div
        className="absolute rounded-full"
        style={{ width: currentSize, height: currentSize, background: `radial-gradient(circle, ${color} 0%, ${secondaryColor} 100%)`, filter: `blur(${currentBlur}px)`, opacity, left: "10%", top: "10%", willChange: 'transform', transform: 'translateZ(0)' }}
        animate={isMobile ? { scale: [1, 1.08, 1] } : { scale: [1, 1.2, 0.9, 1.1, 1], borderRadius: ["60% 40% 30% 70% / 60% 30% 70% 40%", "30% 60% 70% 40% / 50% 60% 30% 60%", "60% 40% 30% 70% / 60% 30% 70% 40%", "40% 60% 60% 40% / 70% 30% 50% 60%", "60% 40% 30% 70% / 60% 30% 70% 40%"] }}
        transition={isMobile ? { duration: speed * 2, repeat: Infinity, repeatType: "mirror", ease: "easeInOut" } : { duration: speed, repeat: Infinity, ease: "easeInOut" }}
      />
      <motion.div
        className="absolute rounded-full"
        style={{ width: currentSize * 0.7, height: currentSize * 0.7, background: `radial-gradient(circle, ${secondaryColor} 0%, ${color} 100%)`, filter: `blur(${currentBlur}px)`, opacity: opacity * 0.8, right: "10%", bottom: "15%", willChange: 'transform', transform: 'translateZ(0)' }}
        animate={isMobile ? { scale: [1, 1.08, 1] } : { scale: [1, 0.9, 1.2, 1, 1], borderRadius: ["40% 60% 60% 40% / 70% 30% 50% 60%", "60% 40% 30% 70% / 60% 30% 70% 40%", "30% 60% 70% 40% / 50% 60% 30% 60%", "60% 40% 30% 70% / 60% 30% 70% 40%", "40% 60% 60% 40% / 70% 30% 50% 60%"] }}
        transition={isMobile ? { duration: speed * 2, repeat: Infinity, repeatType: "mirror", ease: "easeInOut" } : { duration: speed * 1.2, repeat: Infinity, ease: "easeInOut" }}
      />
    </div>
  );
}

function BorderBeam({
  size = 80,
  duration = 8,
  anchor = 90,
  borderWidth = 1.5,
  colorFrom = '#ff1493',
  colorTo = '#ff69b4',
  delay = 0,
  className = '',
}: {
  size?: number; duration?: number; anchor?: number;
  borderWidth?: number; colorFrom?: string; colorTo?: string;
  delay?: number; className?: string;
}) {
  return (
    <div
      style={{ '--border-width': `${borderWidth}px` } as React.CSSProperties}
      className={`pointer-events-none absolute inset-0 rounded-[inherit] [border:var(--border-width)_solid_transparent] ![mask-clip:padding-box,border-box] ![mask-composite:intersect] [mask:linear-gradient(transparent,transparent),linear-gradient(white,white)] ${className}`}
    >
      <motion.div
        style={{
          width: size,
          height: size,
          background: `linear-gradient(to left, ${colorFrom}, ${colorTo}, transparent)`,
          offsetPath: `rect(0 auto auto 0 round ${size}px)`,
          offsetAnchor: `${anchor}% 50%`,
        }}
        initial={{ offsetDistance: '0%' }}
        animate={{ offsetDistance: '100%' }}
        transition={{ duration, delay, repeat: Infinity, ease: 'linear' }}
        className="absolute aspect-square"
      />
    </div>
  );
}

const ScrollProgressBar = () => {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 100,
    damping: 30,
    restDelta: 0.001
  });

  return (
    <motion.div
      className="fixed top-0 left-0 right-0 h-[2px] bg-primary origin-left z-[100]"
      style={{ scaleX }}
    />
  );
};

const LoadingScreen = ({ onFinish, mediaLogoPreview, logoReady }: { onFinish: () => void; mediaLogoPreview: string; logoReady: boolean }) => {
  const [percent, setPercent] = useState(0);
  const onFinishRef = useRef(onFinish);

  useEffect(() => {
    onFinishRef.current = onFinish;
  }, [onFinish]);

  useEffect(() => {
    let animationFrameId: number;
    const startTime = performance.now();
    const duration = 1200; // Snappy but highly satisfying loading duration
    let finishedTimeoutId: NodeJS.Timeout | null = null;
    let hasRunFinish = false;

    const updateProgress = (now: number) => {
      const elapsed = now - startTime;
      const pct = Math.min(100, Math.floor((elapsed / duration) * 100));
      setPercent(pct);

      if (pct < 100) {
        animationFrameId = requestAnimationFrame(updateProgress);
      } else if (!hasRunFinish) {
        hasRunFinish = true;
        finishedTimeoutId = setTimeout(() => {
          onFinishRef.current();
        }, 400); // Slight delay at 100% before starting AnimatePresence fade out
      }
    };

    animationFrameId = requestAnimationFrame(updateProgress);

    return () => {
      cancelAnimationFrame(animationFrameId);
      if (finishedTimeoutId) clearTimeout(finishedTimeoutId);
    };
  }, []);

  return (
    <motion.div 
      initial={{ opacity: 1 }}
      exit={{ 
        opacity: 0,
        filter: "blur(20px)",
        scale: 1.05,
        transition: { duration: 0.8, ease: [0.16, 1, 0.3, 1] }
      }}
      className="fixed inset-0 z-[10000] overflow-hidden flex flex-col items-center justify-center bg-[#050505]"
      style={{ contain: 'strict', isolation: 'isolate' }}
    >
      {/* Cinematic Ambient Glow */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] rounded-full bg-primary/10 blur-[130px] pointer-events-none z-0" />
      
      {/* Subtle floating dust inside loading screen */}
      <div className="absolute inset-0 opacity-[0.08] mix-blend-overlay pointer-events-none z-0 bg-[radial-gradient(#ffffff_1px,transparent_1px)] [background-size:16px_16px]" />

      <div className="relative z-10 flex flex-col items-center justify-center gap-10 max-w-sm px-6 text-center">
        {/* SMM Logo / Icon */}
        <motion.div
          initial={{ opacity: 0, y: 30, scale: 0.9 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
          className="flex flex-col items-center gap-6"
        >
          <Logo customSrc={mediaLogoPreview} size="lg" mode="media" variant="light" className="h-16 md:h-20 w-auto object-contain" />
        </motion.div>

        {/* Progress Display */}
        <div className="flex flex-col items-center gap-4 w-60">
          {/* sleek bar */}
          <div className="h-[2px] w-full bg-white/10 rounded-full overflow-hidden relative">
            <motion.div 
              className="absolute top-0 left-0 h-full bg-gradient-to-r from-primary to-pink-500 rounded-full"
              style={{ width: `${percent}%` }}
            />
          </div>
          
          <div className="flex items-center justify-between w-full font-mono text-[10px] uppercase tracking-widest text-[#999999]/80 font-bold">
            <span>Loading Experience</span>
            <motion.span className="text-primary font-black">
              {percent}%
            </motion.span>
          </div>
        </div>
      </div>
    </motion.div>
  );
};

const FloatingParticles = () => {
  const [isLowPower, setIsLowPower] = useState(false);
  
  useEffect(() => {
    if (window.matchMedia("(pointer: coarse)").matches || window.innerWidth < 1180) {
      setIsLowPower(true);
    }
  }, []);

  const particlesCount = isLowPower ? 8 : 40;
  const particles = useMemo(() => Array.from({ length: particlesCount }), [particlesCount]);
  
  return (
    <div className="absolute inset-0 pointer-events-none overflow-hidden" style={{ contain: 'strict' }}>
      {particles.map((_, i) => (
        <motion.div
          key={i}
          initial={{ 
            x: Math.random() * 100 + "%", 
            y: "110%",
            opacity: Math.random() * 0.4 + 0.1
          }}
          animate={{ 
            y: "-10%",
            x: `${(Math.random() - 0.5) * 20 + (i / particlesCount) * 100}%`
          }}
          transition={{ 
            duration: Math.random() * 15 + 15, 
            repeat: Infinity, 
            repeatDelay: isLowPower ? Math.random() * 3 + 1 : undefined,
            ease: "linear",
            delay: Math.random() * 20
          }}
          style={{ willChange: 'transform', transform: 'translateZ(0)' }}
          className="absolute w-1 h-1 bg-primary rounded-full blur-[1px]"
        />
      ))}
    </div>
  );
};

const CountUp = ({ end, duration = 2, suffix = "" }: { end: number; duration?: number; suffix?: string }) => {
  const [count, setCount] = useState(0);
  const nodeRef = useRef(null);
  const isInView = useRef(false);

  const startAnimation = () => {
    let start = 0;
    const increment = end / (duration * 60);
    const timer = setInterval(() => {
      start += increment;
      if (start >= end) {
        setCount(end);
        clearInterval(timer);
      } else {
        setCount(Math.floor(start));
      }
    }, 1000 / 60);
  };

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && !isInView.current) {
          isInView.current = true;
          startAnimation();
        }
      },
      { threshold: 0.1 }
    );
    if (nodeRef.current) observer.observe(nodeRef.current);
    return () => observer.disconnect();
  }, [end]);

  return <span ref={nodeRef}>{count}{suffix}</span>;
};

const Reveal = ({ children, delay = 0, y = 20, duration = 0.8, staggerChildren = false, className = '' }: { children: React.ReactNode; delay?: number; y?: number; duration?: number; staggerChildren?: boolean; className?: string }) => {
  return (
    <motion.div
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.1 }}
      transition={{ 
        duration, 
        delay, 
        ease: [0.21, 1.02, 0.73, 0.99] 
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
};

const PinkDotText = ({ text, className = "" }: { text: string; className?: string }) => {
  if (!text) return null;
  const parts = text.split('.');
  return (
    <span className={className}>
      {parts.map((part, i) => (
        <React.Fragment key={i}>
          {part}
          {i < parts.length - 1 && <span className="text-primary">.</span>}
        </React.Fragment>
      ))}
    </span>
  );
};

const SMEProjectModal = ({ onClose }: { onClose: () => void }) => {
  const [email, setEmail] = useState('');
  const [isSubmitted, setIsSubmitted] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;

    // Append and save to Supabase / localStorage
    const saveInterest = async () => {
      try {
        if (isSupabaseConfigured) {
          const { error } = await supabase
            .from('leads')
            .insert([{ 
              email: email, 
              message: 'Sana SME Project Interest (Modal)',
              contact_name: 'SME Lead'
            }]);
          if (!error) {
            setIsSubmitted(true);
            trackEvent('lead_form_submit', { form_type: 'sme_newsletter', source: 'sana_media' });
            return;
          }
        }
      } catch (err) {
        console.warn('Remote lead submit failed, using local storage:', err);
      }
      // Local fallback
      try {
        const localLeads = JSON.parse(localStorage.getItem('sana_local_leads') || '[]');
        localLeads.push({
          email: email,
          message: 'Sana SME Project Interest (Modal)',
          contact_name: 'SME Lead',
          created_at: new Date().toISOString()
        });
        localStorage.setItem('sana_local_leads', JSON.stringify(localLeads));
      } catch (e) {
        console.warn('Local storage error:', e);
      }
      setIsSubmitted(true);
      trackEvent('lead_form_submit', { form_type: 'sme_newsletter', source: 'sana_media' });
    };
    
    saveInterest();
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[2000] flex items-center justify-center p-6 bg-black/40 backdrop-blur-md"
    >
      <motion.div
        initial={{ scale: 0.9, opacity: 0, y: 20 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        exit={{ scale: 0.9, opacity: 0, y: 20 }}
        transition={{ type: "spring", damping: 25, stiffness: 300 }}
        className="bg-white rounded-[2rem] w-full max-w-[480px] p-8 md:p-10 relative overflow-hidden shadow-2xl"
      >
        <button 
          onClick={onClose}
          className="absolute top-6 right-6 w-10 h-10 flex items-center justify-center rounded-full hover:bg-black/5 transition-colors"
        >
          <X className="w-5 h-5 text-gray-400" />
        </button>

        <div className="flex flex-col items-center text-center space-y-6">
          <motion.div 
            initial={{ y: -10, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.1 }}
            className="px-4 py-1.5 bg-primary rounded-full text-[10px] font-black tracking-[0.3em] text-white uppercase"
          >
            NEW
          </motion.div>

          <div className="space-y-4">
            <h2 className="text-4xl md:text-5xl font-black text-black leading-tight uppercase font-[Bebas_Neue]">
              Introducing the <br/>
              <span className="text-primary">Sana SME Project</span>
            </h2>
            <p className="text-on-surface-dim text-sm leading-relaxed max-w-[340px] mx-auto">
              A dedicated programme now live 1st June 2026 to empower small and medium businesses across Zambia with digital tools, mentorship, and growth frameworks.
            </p>
          </div>

          <AnimatePresence mode="wait">
            {isSubmitted ? (
              <motion.div
                key="success"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="w-full py-4 bg-green-50 rounded-2xl border border-green-100"
              >
                <p className="text-green-600 font-bold text-sm">
                  You're registered! We'll be in touch.
                </p>
              </motion.div>
            ) : (
              <motion.form 
                key="form"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                onSubmit={handleSubmit}
                className="w-full space-y-3"
              >
                <input 
                  type="email"
                  required
                  placeholder="your@email.com"
                  className="w-full px-6 py-4 bg-gray-50 border border-gray-100 rounded-2xl text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 transition-all text-center"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
                <button 
                  type="submit"
                  className="w-full bg-primary text-white font-bold py-4 rounded-2xl shadow-[0_8px_20px_rgba(255,20,147,0.3)] hover:brightness-110 active:scale-[0.98] transition-all text-sm"
                >
                  Register My Interest
                </button>
              </motion.form>
            )}
          </AnimatePresence>
        </div>

        {/* Decorative elements */}
        <div className="absolute -bottom-12 -right-12 w-32 h-32 bg-primary/5 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -top-12 -left-12 w-32 h-32 bg-primary/5 rounded-full blur-3xl pointer-events-none" />
      </motion.div>
    </motion.div>
  );
};

const SMEDetailsModal = ({ onClose }: { onClose: () => void }) => {
  const [isMobile, setIsMobile] = useState(false);
  useEffect(() => {
    const media = window.matchMedia("(max-width: 1180px)");
    setIsMobile(media.matches);
    const listener = (e: MediaQueryListEvent) => setIsMobile(e.matches);
    media.addEventListener("change", listener);
    return () => media.removeEventListener("change", listener);
  }, []);

  const handleScrollTo = (elementId: string) => {
    onClose();
    setTimeout(() => {
      const el = document.getElementById(elementId);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth' });
      }
    }, 150);
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[2000] flex items-end md:items-center justify-center bg-black/70 backdrop-blur-sm"
    >
      <motion.div
        initial={isMobile ? { y: '100%' } : { scale: 0.95, opacity: 0, y: 30 }}
        animate={isMobile ? { y: 0 } : { scale: 1, opacity: 1, y: 0 }}
        exit={isMobile ? { y: '100%' } : { scale: 0.95, opacity: 0, y: 30 }}
        transition={{ type: "spring", damping: 30, stiffness: 350 }}
        className="bg-white !bg-white text-black outline-none w-full md:max-w-4xl rounded-t-[2rem] md:rounded-[2rem] max-h-[88vh] md:max-h-[90vh] flex flex-col relative overflow-hidden shadow-2xl"
        style={{ backgroundColor: '#ffffff', opacity: 1, WebkitBackdropFilter: 'none', backdropFilter: 'none' }}
      >
        {/* Mobile Drag Handle */}
         <div className="md:hidden flex justify-center py-3.5 flex-none bg-white !bg-white border-b border-black/5">
          <div className="w-12 h-1.5 bg-gray-200 rounded-full" />
        </div>

        {/* Close Button */}
        <button 
          onClick={onClose}
          className="absolute top-4 right-4 md:top-6 md:right-6 w-10 h-10 flex items-center justify-center rounded-full hover:bg-black/5 transition-colors z-20 animate-fade-in"
        >
          <X className="w-5 h-5 text-gray-500" />
        </button>

        {/* Scrollable Content */}
        <div 
          className="overflow-y-auto p-5 md:p-8 space-y-8 flex-1 overscroll-contain touch-pan-y"
          style={{ WebkitOverflowScrolling: 'touch', overscrollBehavior: 'contain' }}
        >
          {/* Header */}
          <div className="pr-10">
            <span className="text-[10px] font-black tracking-[0.3em] uppercase text-primary">SME Growth Project Programme</span>
            <h2 className="text-3xl sm:text-4xl md:text-4xl font-headline font-black uppercase text-black mt-1 leading-tight">Zambian Enterprise Growth Engine</h2>
          </div>

          {/* Section 1 — About */}
          <div>
            <h3 className="font-headline font-black text-lg sm:text-xl md:text-xl uppercase tracking-wider text-black border-l-4 border-primary pl-3 mb-2">
              About Sana Media Marketing
            </h3>
            <p className="text-on-surface-dim text-sm sm:text-base md:text-base leading-relaxed">
              Based in Lusaka, Zambia, Sana Media Marketing is a full-service creative and marketing firm established in 2019. We provide graphic design, social media management, site design, media production, event & PR, and branding to clients in Zambia and South Africa. This service package is purpose-built for Zambian small enterprises' market conditions, growth stages, and budgetary constraints. Together, we come in, audit, build, execute, and develop.
            </p>
          </div>

          {/* Section 2 — Challenges */}
          <div>
            <h3 className="font-headline font-black text-lg sm:text-xl md:text-xl uppercase tracking-wider text-black border-l-4 border-primary pl-3 mb-2">
              Challenges We Solve
            </h3>
            <ul className="space-y-2">
              {[
                "Invisible online — no steady social presence",
                "No time to oversee content development",
                "Unable to afford internal marketing staff",
                "Unreliable branding that erodes customer confidence",
                "No lead generation or growth tracking system",
                "Ignoring the digital economy completely"
              ].map((item, index) => (
                <li key={index} className="flex items-start gap-2 text-sm sm:text-base md:text-base text-on-surface-dim">
                  <span className="text-primary text-base font-bold select-none">•</span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Section 3 — How We Help */}
          <div>
            <h3 className="font-headline font-black text-lg sm:text-xl md:text-xl uppercase tracking-wider text-black border-l-4 border-primary pl-3 mb-2">
              How Sana Media Helps
            </h3>
            <p className="text-on-surface-dim text-sm sm:text-base md:text-base leading-relaxed mb-3">
              Our all-inclusive marketing services offer a structured, all-in-one growth engine built for long-term success — helping firms scale without the corporate price tag.
            </p>
            <ul className="space-y-2">
              {[
                "Expert content production: visuals and video",
                "A dedicated account manager in charge of everything",
                "A structured marketing strategy for 3, 6, or 12 months",
                "Unified brand identity across all platforms",
                "Lead monitoring, WhatsApp Business integration & monthly growth reports"
              ].map((item, index) => (
                <li key={index} className="flex items-start gap-2 text-sm sm:text-base md:text-base text-on-surface-dim">
                  <span className="text-primary text-base font-bold select-none">✓</span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Section 4 — Packages */}
          <div>
            <h3 className="font-headline font-black text-lg sm:text-xl md:text-xl uppercase tracking-wider text-black border-l-4 border-primary pl-3 mb-4">
              Our Packages
            </h3>
            <div className="flex flex-col md:flex-row gap-5">
              {/* Card 1 */}
              <div className="flex-1 p-5 sm:p-6 md:p-6 rounded-2xl border border-black/5 bg-gray-50 flex flex-col justify-between">
                <div>
                  <span className="text-[10px] font-black tracking-widest text-primary uppercase">Package 01</span>
                  <h4 className="font-headline font-black text-base sm:text-lg md:text-lg uppercase text-black mt-1 mb-2">Onboarding</h4>
                  <div className="space-y-2 text-xs sm:text-sm md:text-sm leading-relaxed text-on-surface-dim mb-4">
                    <div><strong className="text-black">Monthly Investment:</strong> <br/>Month 1: K3,500 (Promotional),<br/>Month 2: K5,000 onwards</div>
                    <div><strong className="text-black">Minimum Term:</strong> 3 Months</div>
                    <div><strong className="text-black">Ideal For:</strong> Startups & Micro Businesses</div>
                  </div>
                </div>
                <div className="border-t border-black/5 pt-4 mt-2">
                  <ul className="space-y-1.5 text-xs text-black/60 font-semibold">
                    <li>✓ 8 Graphics + 2 Videos/month</li>
                    <li>✓ All Meta Platforms</li>
                    <li>✓ Dedicated Account Manager</li>
                  </ul>
                </div>
              </div>

              {/* Card 2 */}
              <div className="flex-1 p-5 sm:p-6 md:p-6 rounded-2xl border border-black/5 bg-gray-50 flex flex-col justify-between">
                <div>
                  <span className="text-[10px] font-black tracking-widest text-primary uppercase">Package 02</span>
                  <h4 className="font-headline font-black text-base sm:text-lg md:text-lg uppercase text-black mt-1 mb-2">6 Month Contract</h4>
                  <div className="space-y-2 text-xs sm:text-sm md:text-sm leading-relaxed text-on-surface-dim mb-4">
                    <div><strong className="text-black">Monthly Investment:</strong> <br/>Month 1–3: K3,500/month,<br/>Month 4–6: K5,000/month</div>
                    <div><strong className="text-black">Minimum Term:</strong> 6 Months</div>
                    <div><strong className="text-black">Ideal For:</strong> Growing SMEs, 2–5 Years Old</div>
                  </div>
                </div>
                <div className="border-t border-black/5 pt-4 mt-2">
                  <ul className="space-y-1.5 text-xs text-black/60 font-semibold">
                    <li>✓ 8 Graphics + 2 Videos/month</li>
                    <li>✓ All Meta Platforms</li>
                    <li>✓ Dedicated Account Manager</li>
                  </ul>
                </div>
              </div>

              {/* Card 3 */}
              <div className="flex-grow flex-shrink-0 md:w-1/3 p-5 sm:p-6 md:p-6 rounded-2xl border border-primary/25 bg-primary text-white flex flex-col justify-between shadow-[0_12px_24px_rgba(255,20,147,0.25)]">
                <div>
                  <span className="text-[10px] font-black tracking-widest text-white/80 uppercase">Most Popular</span>
                  <h4 className="font-headline font-black text-base sm:text-lg md:text-lg uppercase text-white mt-1 mb-2">12 Month Contract</h4>
                  <div className="space-y-2 text-xs sm:text-sm md:text-sm leading-relaxed text-white/90 mb-4">
                    <div><strong className="text-white">Monthly Investment:</strong> <br/>K3,500/month for full 12 months</div>
                    <div><strong className="text-white">Minimum Term:</strong> 12 Months</div>
                    <div><strong className="text-white">Ideal For:</strong> Established SMEs Scaling Up</div>
                  </div>
                </div>
                <div className="border-t border-white/15 pt-4 mt-2">
                  <ul className="space-y-1.5 text-xs text-white/90 font-semibold">
                    <li>✓ 8 Graphics + 2 Videos/month</li>
                    <li>✓ All Meta Platforms</li>
                    <li>✓ Dedicated Account Manager</li>
                  </ul>
                </div>
              </div>
            </div>
          </div>

          {/* Section 5 — Package Notes */}
          <div>
            <h3 className="font-headline font-black text-lg sm:text-xl md:text-xl uppercase tracking-wider text-black border-l-4 border-primary pl-3 mb-2">
              Package Notes
            </h3>
            <ul className="space-y-2">
              {[
                "All packages require a signed consultancy agreement before work commences",
                "Additional services quoted separately at preferential rates for package clients",
                "Packages reviewed at end of term — upgrade, renew, or exit with 30 days written notice",
                "5% commission on any new SME client referred by an existing package client",
                "All pricing is in ZMW"
              ].map((item, index) => (
                <li key={index} className="flex items-start gap-2 text-sm sm:text-base md:text-base text-on-surface-dim">
                  <span className="text-primary text-base font-bold select-none">•</span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Section 6 — CTA strip */}
          <div className="bg-primary/5 rounded-[1.5rem] p-5 sm:p-6 md:p-6 border border-primary/10 flex flex-col md:flex-row items-center justify-between gap-4">
            <div>
              <h4 className="font-headline font-black text-lg uppercase text-black">Ready to grow?</h4>
              <p className="text-xs sm:text-sm md:text-sm text-on-surface-dim">Secure your brand's growth package with our expert agency team today.</p>
            </div>
            <div className="flex flex-col sm:flex-row gap-3 w-full md:w-auto">
              <button 
                onClick={() => handleScrollTo('growth')}
                className="flex-1 sm:flex-initial text-center justify-center bg-primary text-white border-none rounded-full px-6 py-3.5 text-[11px] font-black tracking-[0.1em] uppercase cursor-pointer shadow-[0_4px_12px_rgba(255,20,147,0.25)] hover:brightness-110 active:scale-95 transition-all"
              >
                Register Your Interest
              </button>
              <button 
                onClick={() => { handleScrollTo('contact'); trackEvent('contact_cta_click', { location: 'hero' }); }}
                className="flex-1 sm:flex-initial text-center justify-center bg-black text-white border-none rounded-full px-6 py-3.5 text-[11px] font-black tracking-[0.1em] uppercase cursor-pointer hover:bg-neutral-800 active:scale-95 transition-all"
              >
                Contact Us
              </button>
            </div>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
};

const AnimatedTestimonials = ({ testimonials }: { testimonials: { quote: string; name: string; designation: string; src: string }[] }) => {
  const [active, setActive] = useState(0);
  const [autoplay, setAutoplay] = useState(true);

  useEffect(() => {
    if (!autoplay) return;
    const interval = setInterval(() => {
      setActive(prev => (prev + 1) % testimonials.length);
    }, 4000);
    return () => clearInterval(interval);
  }, [autoplay, testimonials.length]);

  const prev = () => { setActive(p => (p - 1 + testimonials.length) % testimonials.length); setAutoplay(false); };
  const next = () => { setActive(p => (p + 1) % testimonials.length); setAutoplay(false); };

  return (
    <div className="max-w-3xl mx-auto">
      {/* Text content */}
      <div className="flex flex-col gap-6 text-center">
        <AnimatePresence mode="wait">
          <motion.div
            key={active}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.4, ease: "easeInOut" }}
            className="space-y-4"
          >
            <div className="text-5xl text-primary/20 font-headline font-black leading-none">"</div>
            <p className="text-on-surface-dim text-lg md:text-xl leading-relaxed">{testimonials[active].quote}</p>
            <div className="pt-4 border-t border-black/5 max-w-xs mx-auto">
              <div className="font-black text-lg text-black">{testimonials[active].name}</div>
              <div className="text-[10px] text-primary font-black uppercase tracking-[0.2em] mt-1">{testimonials[active].designation}</div>
            </div>
          </motion.div>
        </AnimatePresence>
        {/* Controls */}
        <div className="flex items-center justify-center gap-4 pt-2">
          <button onClick={prev} className="w-10 h-10 rounded-full border-2 border-black/10 flex items-center justify-center hover:border-primary hover:text-primary transition-all">
            <span className="material-symbols-outlined text-lg">arrow_back</span>
          </button>
          <button onClick={next} className="w-10 h-10 rounded-full border-2 border-black/10 flex items-center justify-center hover:border-primary hover:text-primary transition-all">
            <span className="material-symbols-outlined text-lg">arrow_forward</span>
          </button>
          <div className="flex gap-2 ml-2">
            {testimonials.map((_, i) => (
              <button key={i} onClick={() => { setActive(i); setAutoplay(false); }}
                className={`rounded-full transition-all duration-300 ${i === active ? 'w-6 h-2 bg-primary' : 'w-2 h-2 bg-black/20'}`}
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default function SanaMedia() {
  const [isLoading, setIsLoading] = useState(false);
  const [showSMEModal, setShowSMEModal] = useState(false);
  const [showSMEInfo, setShowSMEInfo] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [navActiveIndex, setNavActiveIndex] = useState(0);
  const [isManualNav, setIsManualNav] = useState(false);
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [isNewsletterSubmitted, setIsNewsletterSubmitted] = useState(false);
  const [newsletterError, setNewsletterError] = useState(false);
  const [formState, setFormState] = useState({
    name: '',
    email: '',
    service: 'Social Media Management',
    message: '',
    submitted: false,
    loading: false
  });
  const [formErrors, setFormErrors] = useState({
    name: false,
    email: false,
    message: false
  });
  const [smeForm, setSmeForm] = useState({ business: '', name: '', email: '', phone: '' });
  const [smeSubmitted, setSmeSubmitted] = useState(false);
  const [isAdminOpen, setIsAdminOpen] = useState(false);
  const [adminPassword, setAdminPassword] = useState('');
  const [adminAuthed, setAdminAuthed] = useState(false);
  const [adminError, setAdminError] = useState('');
  // Persistent public logo URL loaded directly from Supabase Storage & settings table
  const [mediaLogoPreview, setMediaLogoPreview] = useState<string>('');
  const [mediaLogoFile, setMediaLogoFile] = useState<File | null>(null);
  const [logoReady, setLogoReady] = useState(false);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [isSavingSettings, setIsSavingSettings] = useState(false);
  const [saveMessage, setSaveMessage] = useState('');
  const [saveStatusType, setSaveStatusType] = useState<'success' | 'error' | 'info'>('info');

  useEffect(() => {
    let isMounted = true;
    const loadSettings = async () => {
      try {
        if (isSupabaseConfigured) {
          const { data, error } = await supabase
            .from('settings')
            .select('value')
            .eq('id', 'sana_media_logo')
            .maybeSingle();

          if (!error && data?.value && data.value.trim() !== '' && isMounted) {
            setMediaLogoPreview(data.value.trim());
          } else if (isMounted) {
            // Default to the pre-uploaded public sana-media-logo.png in the logos bucket
            const { data: defaultUrlData } = supabase.storage
              .from('logos')
              .getPublicUrl('sana-media-logo.png');
            if (defaultUrlData?.publicUrl) {
              setMediaLogoPreview(defaultUrlData.publicUrl);
            }
          }
        }
      } catch (err) {
        console.warn('Unable to load remote logo from Supabase:', err);
      } finally {
        if (isMounted) {
          setLogoReady(true);
        }
      }
    };
    loadSettings();
    // Clear any legacy localStorage value so client browsers rely purely on Supabase
    localStorage.removeItem('sana_media_logo');
    return () => { isMounted = false; };
  }, []);

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setMediaLogoFile(file);

    // Provide immediate local preview for the admin UI while pending save
    const objectUrl = URL.createObjectURL(file);
    setMediaLogoPreview(objectUrl);
    setHasUnsavedChanges(true);
    setSaveMessage('');
  };

  const handleResetLogo = () => {
    setMediaLogoFile(null);
    const { data: defaultUrlData } = supabase.storage
      .from('logos')
      .getPublicUrl('sana-media-logo.png');
    const defaultUrl = defaultUrlData?.publicUrl || '';
    setMediaLogoPreview(defaultUrl);
    setHasUnsavedChanges(true);
    setSaveMessage('');
  };

  const saveSettings = async () => {
    if (!hasUnsavedChanges || isSavingSettings) return;

    setIsSavingSettings(true);
    setSaveMessage('');
    setSaveStatusType('info');

    try {
      if (!isSupabaseConfigured) {
        throw new Error('Supabase is not configured. Please verify your Supabase environment variables.');
      }

      let finalLogoUrl = mediaLogoPreview;

      // 1. If a new logo file was selected, upload directly to the 'logos' bucket in Supabase Storage
      if (mediaLogoFile) {
        setSaveMessage('Uploading to Supabase Storage...');
        const fileExt = mediaLogoFile.name.split('.').pop()?.toLowerCase() || 'png';
        const fileName = `sana-media-logo-${Date.now()}.${fileExt}`;

        const { data: uploadData, error: uploadError } = await supabase.storage
          .from('logos')
          .upload(fileName, mediaLogoFile, {
            cacheControl: '3600',
            upsert: true
          });

        if (uploadError) {
          throw new Error(`Storage upload failed: ${uploadError.message}`);
        }

        // 2. Retrieve public URL for that file using getPublicUrl
        const { data: urlData } = supabase.storage
          .from('logos')
          .getPublicUrl(uploadData?.path || fileName);

        if (!urlData?.publicUrl) {
          throw new Error('Could not retrieve public URL from Supabase Storage.');
        }

        finalLogoUrl = urlData.publicUrl;
        setMediaLogoPreview(finalLogoUrl);
        setMediaLogoFile(null);
      }

      // 3. Save that public URL into the sana_media_logo field in the Supabase settings table
      setSaveMessage('Saving to Supabase settings...');
      const { error: dbError } = await supabase
        .from('settings')
        .upsert(
          { id: 'sana_media_logo', value: finalLogoUrl || '' },
          { onConflict: 'id' }
        );

      if (dbError) {
        throw new Error(`Failed to save to Supabase: ${dbError.message}`);
      }

      // Remove any legacy local storage key
      localStorage.removeItem('sana_media_logo');

      setHasUnsavedChanges(false);
      setSaveStatusType('success');
      setSaveMessage('Saved to Supabase Storage & settings ✓');
      setTimeout(() => setSaveMessage(''), 3500);
    } catch (err: any) {
      console.error('Error saving site settings:', err);
      setSaveStatusType('error');
      setSaveMessage(err.message || 'Failed to save settings');
    } finally {
      setIsSavingSettings(false);
    }
  };
  const { scrollY } = useScroll();
  const navigate = useNavigate();
  
  const handleContactSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const errors = {
      name: !formState.name.trim(),
      email: !formState.email.trim(),
      message: !formState.message.trim()
    };
    setFormErrors(errors);

    if (Object.values(errors).some(v => v)) return;

    setFormState(prev => ({ ...prev, loading: true }));
    
    try {
      if (isSupabaseConfigured) {
        const { error } = await supabase
          .from('leads')
          .insert([{
            contact_name: formState.name,
            email: formState.email,
            message: `${formState.service}: ${formState.message}`
          }]);
        if (error) console.warn('Supabase lead submit warning:', error);
      } else {
        const localLeads = JSON.parse(localStorage.getItem('sana_local_leads') || '[]');
        localLeads.push({
          contact_name: formState.name,
          email: formState.email,
          message: `${formState.service}: ${formState.message}`,
          created_at: new Date().toISOString()
        });
        localStorage.setItem('sana_local_leads', JSON.stringify(localLeads));
      }
      setFormState(prev => ({ ...prev, loading: false, submitted: true }));
      trackEvent('contact_form_submit', { service: formState.service, source: 'sana_media' });
    } catch (err) {
      console.warn('Error submitting contact form, saving locally:', err);
      try {
        const localLeads = JSON.parse(localStorage.getItem('sana_local_leads') || '[]');
        localLeads.push({
          contact_name: formState.name,
          email: formState.email,
          message: `${formState.service}: ${formState.message}`,
          created_at: new Date().toISOString()
        });
        localStorage.setItem('sana_local_leads', JSON.stringify(localLeads));
      } catch (e) {
        console.warn('Local storage error:', e);
      }
      setFormState(prev => ({ ...prev, loading: false, submitted: true }));
    }
  };

  useEffect(() => {
    const hasSeen = localStorage.getItem('sana_sme_modal_seen');
    const now = new Date();
    // Launch day requirement: on/after 2026-06-01
    const isLaunchTime = now >= new Date('2026-06-01T00:00:00');
    
    if (!hasSeen && isLaunchTime) {
      const timer = setTimeout(() => {
        setShowSMEModal(true);
      }, 2000);
      return () => clearTimeout(timer);
    }
  }, []);

  const handleLoadingFinish = useCallback(() => {
    setIsLoading(false);
    sessionStorage.setItem('sana_loaded', 'true');
  }, []);

  useEffect(() => {
    if (isManualNav) return;

    const handleScrollActive = () => {
      const sections = ['home', 'growth', 'services', 'clients', 'internship', 'contact'];
      let currentSection = 'home';
      const viewportMid = window.innerHeight * 0.35; // Check near upper third of viewport

      for (const id of sections) {
        const el = document.getElementById(id);
        if (el) {
          const rect = el.getBoundingClientRect();
          if (rect.top <= viewportMid) {
            currentSection = id;
          }
        }
      }

      // If at the very bottom of the page, set to contact
      const isAtBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 100;
      if (isAtBottom && document.getElementById('contact')) {
        currentSection = 'contact';
      }

      let navIndex = 0;
      if (currentSection === 'home') navIndex = 0;
      else if (currentSection === 'growth') navIndex = 1;
      else if (currentSection === 'services' || currentSection === 'clients' || currentSection === 'internship') navIndex = 2;
      else if (currentSection === 'contact') navIndex = 4;

      setNavActiveIndex(navIndex);
    };

    window.addEventListener('scroll', handleScrollActive, { passive: true });
    // Initial check
    handleScrollActive();

    return () => window.removeEventListener('scroll', handleScrollActive);
  }, [isManualNav]);
  
  const heroY = useTransform(scrollY, [0, 500], [0, 150]);
  const heroOpacity = useTransform(scrollY, [0, 400], [1, 0]);

  useEffect(() => {
    let frameId: number;
    const handleScroll = () => {
      if (frameId) cancelAnimationFrame(frameId);
      frameId = requestAnimationFrame(() => {
        setIsScrolled(window.scrollY > 50);
      });
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => {
        window.removeEventListener('scroll', handleScroll);
        if (frameId) cancelAnimationFrame(frameId);
    };
  }, []);

  const services = [
    { icon: 'campaign', title: 'Social Media Management', desc: 'Strategic presence on Facebook, Instagram, Twitter, LinkedIn & Google. We build engagement and grow brand awareness.', highlight: true },
    { icon: 'draw', title: 'Brand Development', desc: 'Elevating brand identity and maintaining a positive, consistent online reputation that resonates with your audience.' },
    { icon: 'video_camera_front', title: 'Cinematography', desc: 'High-quality video production for commercials, documentaries, TV shows, drama series, and animations.' },
    { icon: 'language', title: 'Web Services', desc: 'Professional, responsive website development with ongoing maintenance plus corporate email setup.' },
    { icon: 'print', title: 'Graphic Design & Print', desc: 'Flyers, brochures, business cards, billboards and large format printing for banners and promotional materials.' },
    { icon: 'sms', title: 'Bulk SMS Service', desc: 'Reach your audience quickly with customizable SMS solutions for promotions, announcements, and alerts.' },
    { icon: 'inventory_2', title: 'Exclusive Brand Distribution', desc: 'Authorized distributor for Alex Varga, Swiss Cougar, Kooshty, Gary Player, Okiyo, Altitude and more.' },
    { icon: 'shopping_bag', title: 'Sana Mart', desc: 'Shop premium corporate gifts, apparel and lifestyle products from our online store — delivered across Zambia.', mart: true },
    { icon: 'favorite', title: 'RSVP & Wedding Websites', desc: 'Beautiful, mobile-first wedding and event websites with guest RSVP, event details, gallery and countdown, ready to share on WhatsApp.', rsvp: true },
  ];

  const navItems: NavItem[] = [
    { id: 'home', icon: <Home />, label: 'Home', onClick: () => { 
      setIsManualNav(true);
      setNavActiveIndex(0); 
      window.scrollTo({ top: 0, behavior: 'smooth' });
      setTimeout(() => setIsManualNav(false), 800);
    }},
    { id: 'growth', icon: <TrendingUp />, label: 'Growth by Design', onClick: () => { 
      setIsManualNav(true);
      setNavActiveIndex(1); 
      setTimeout(() => {
        document.getElementById('growth')?.scrollIntoView({ behavior: 'smooth' });
        setTimeout(() => setIsManualNav(false), 800);
      }, 100);
    }},
    { id: 'services', icon: <Layers />, label: 'Services', onClick: () => { 
      setIsManualNav(true);
      setNavActiveIndex(2); 
      setTimeout(() => {
        document.getElementById('services')?.scrollIntoView({ behavior: 'smooth' });
        setTimeout(() => setIsManualNav(false), 800);
      }, 100);
    }},
    { id: 'mart', icon: <ShoppingBag />, label: 'Mart', onClick: () => { navigate('/mart'); } },
    { id: 'contact', icon: <Phone />, label: 'Contact', onClick: () => { 
      setIsManualNav(true);
      setNavActiveIndex(4); 
      setTimeout(() => {
        document.getElementById('contact')?.scrollIntoView({ behavior: 'smooth' });
        setTimeout(() => setIsManualNav(false), 800);
      }, 100);
    }},
  ];

  const clients = [
    "Purple Rhino Expos & Events", "stefanutti stocks", "Ministry of Technology & Science", "Zambezi Diamond",
    "Nemchem Agri", "Harvey Roofing Products", "ASTRAK", "Lusaka Motor Show",
    "Pizza da Francesco", "Ministry of Youth, Sport & Arts", "Liege Africa Construction", "Trident Preparatory",
    "Zambia Institute of Marketing", "LAWS", "Zambia Tourism (Let's Explore)", "Shamba Lodge",
    "Ney Hair", "Ashok Leyland", "ConExpo Zambia", "Presidential Delivery Unit"
  ];

  return (
    <div className="min-h-screen bg-surface selection:bg-primary/20 selection:text-primary theme-media">
      <ScrollProgressBar />
      
      <header className={`fixed top-0 w-full z-50 transition-all duration-300 ${isScrolled ? 'bg-surface/80 backdrop-blur-xl border-b border-black/5' : 'bg-transparent'}`}>
        <AnnouncementBar />
        <div className="max-w-7xl mx-auto px-5 sm:px-7 md:px-8 h-16 tablet:h-[72px] md:h-20 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button onClick={() => setIsMenuOpen(!isMenuOpen)} className="w-9 h-9 tablet:w-11 tablet:h-11 flex items-center justify-center rounded-full hover:bg-black/5 transition-colors md:hidden relative z-[60]">
              <span className="material-symbols-outlined text-xl tablet:text-2xl text-black">{isMenuOpen ? 'close' : 'menu'}</span>
            </button>
            <div className="flex items-center gap-2 md:gap-3">
              {logoReady ? <Logo customSrc={mediaLogoPreview} size="md" mode="media" /> : <div style={{ height: '48px', width: 'auto' }} />}
              <div className="flex sm:hidden items-center gap-2 px-2 py-1 rounded-full bg-primary/10 border border-primary/20">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={navActiveIndex}
                    initial={{ scale: 0.5, opacity: 0, rotate: -20 }}
                    animate={{ scale: 1, opacity: 1, rotate: 0 }}
                    exit={{ scale: 0.5, opacity: 0, rotate: 20 }}
                    transition={{ duration: 0.4, ease: "backOut" }}
                    className="flex items-center gap-2"
                  >
                    <span className="material-symbols-outlined text-primary text-base" style={{ fontVariationSettings: "'FILL' 1" }}>
                      {navItems[navActiveIndex]?.id === 'home' ? 'home' : 
                       navItems[navActiveIndex]?.id === 'growth' ? 'trending_up' : 
                       navItems[navActiveIndex]?.id === 'services' ? 'design_services' : 
                       navItems[navActiveIndex]?.id === 'contact' ? 'phone' : 'home'}
                    </span>
                    <span className="text-[9px] font-black uppercase tracking-widest text-primary">
                      {navItems[navActiveIndex]?.label}
                    </span>
                  </motion.div>
                </AnimatePresence>
              </div>
              <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 tablet:px-4 tablet:py-2 rounded-full bg-primary/10 border border-primary/20">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={navActiveIndex}
                    initial={{ scale: 0.5, opacity: 0, rotate: -20 }}
                    animate={{ scale: 1, opacity: 1, rotate: 0 }}
                    exit={{ scale: 0.5, opacity: 0, rotate: 20 }}
                    transition={{ duration: 0.4, ease: "backOut" }}
                    className="flex items-center gap-2"
                  >
                    <span className="material-symbols-outlined text-primary text-lg tablet:text-xl" style={{ fontVariationSettings: "'FILL' 1" }}>
                      {navItems[navActiveIndex]?.id === 'home' ? 'home' : 
                       navItems[navActiveIndex]?.id === 'growth' ? 'trending_up' : 
                       navItems[navActiveIndex]?.id === 'services' ? 'design_services' : 
                       navItems[navActiveIndex]?.id === 'contact' ? 'phone' : 'home'}
                    </span>
                    <span className="text-[10px] font-black uppercase tracking-widest text-primary hidden md:block">
                      {navItems[navActiveIndex]?.label}
                    </span>
                  </motion.div>
                </AnimatePresence>
              </div>
            </div>
          </div>
          <nav className="hidden md:flex items-center gap-1">
            <LimelightNav 
              items={navItems} 
              activeIndex={navActiveIndex} 
              className="bg-transparent border-none h-12" 
              limelightClassName="bg-primary" 
              iconContainerClassName="p-3"
              style={{ '--limelight-color': '#ff1493' } as any}
            />
          </nav>
          <button onClick={() => { setNavActiveIndex(4); setTimeout(() => document.getElementById('contact')?.scrollIntoView({ behavior: 'smooth' }), 100); }} className="px-6 py-2.5 tablet:px-8 tablet:py-3 rounded-full text-sm tablet:text-base font-bold btn btn-limelight bg-primary text-white shadow-[0_4px_20px_rgba(255,20,147,0.3)]">Get In Touch</button>
        </div>
      </header>

      <motion.div initial={false} animate={isMenuOpen ? { opacity: 1, x: 0 } : { opacity: 0, x: '-100%' }} className="fixed inset-0 z-[55] bg-surface md:hidden flex flex-col items-center justify-center gap-8" onClick={() => setIsMenuOpen(false)}>
        <div className="absolute top-6 right-8"><span className="material-symbols-outlined text-3xl text-black">close</span></div>
        {navItems.map((item) => (
          <button 
            key={item.id} 
            onClick={() => {
              setIsMenuOpen(false);
              setTimeout(item.onClick, 300);
            }} 
            className="text-3xl font-headline font-black tracking-tight hover:text-primary transition-colors flex items-center gap-4"
          >
            {item.label}<span className="text-primary">.</span>
          </button>
        ))}
        <button onClick={() => { setIsMenuOpen(false); setNavActiveIndex(4); setTimeout(() => document.getElementById('contact')?.scrollIntoView({ behavior: 'smooth' }), 100); }} className="px-10 py-4 rounded-full text-lg font-bold btn btn-limelight bg-primary text-white shadow-lg">Get In Touch</button>
      </motion.div>

      <main className="relative z-10">
        <section id="home" className="relative min-h-screen flex flex-col items-center justify-center overflow-hidden px-5 sm:px-7 md:px-8 pt-20 pb-24 sm:pb-16 md:pb-0">
          <LiquidBlob color="#ff1493" secondaryColor="#ff69b4" size={500} blur={90} speed={9} opacity={0.18} />

          <motion.div style={{ y: heroY, opacity: heroOpacity }} className="relative z-10 text-center max-w-5xl mx-auto space-y-6 sm:space-y-8 md:space-y-10">
            <motion.div
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ duration: 1, ease: [0.16, 1, 0.3, 1] }}
              className="flex justify-center mb-4 sm:mb-6 md:mb-8"
            >
              {logoReady ? <Logo customSrc={mediaLogoPreview} size="xl" mode="media" className="scale-110 sm:scale-115 tablet:scale-125 md:scale-135" /> : <div style={{ height: '160px', width: 'auto' }} />}
            </motion.div>
            <motion.h1 initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 1, delay: 0.3 }} className="font-headline font-black tracking-[-0.03em] leading-[0.9] text-[clamp(2.5rem,12vw,9rem)] uppercase">MARKETING<br/><span className="text-primary">REDEFINED</span><span className="text-primary">.</span></motion.h1>
            
            <motion.p initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, delay: 0.6 }} className="text-on-surface-dim text-lg sm:text-xl tablet:text-2xl md:text-3xl max-w-2xl mx-auto font-medium leading-relaxed px-4"><PinkDotText text="Sana Media Marketing delivers world-class digital marketing, branding, and media production services empowering businesses across Zambia and beyond." /></motion.p>
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, delay: 0.8 }} className="flex flex-col sm:flex-row gap-4 sm:gap-5 md:gap-6 justify-center items-center pt-8 px-5">
              <button onClick={() => { setNavActiveIndex(2); setTimeout(() => document.getElementById('services')?.scrollIntoView({ behavior: 'smooth' }), 100); }} className="w-full sm:w-auto px-8 sm:px-10 tablet:px-11 md:px-12 py-4 sm:py-5 tablet:py-5 md:py-6 rounded-full font-bold btn btn-limelight bg-primary text-white shadow-[0_8px_30px_rgba(255,20,147,0.35)] flex items-center justify-center gap-2 text-sm sm:text-base tablet:text-base md:text-base">Explore Our Services<span className="material-symbols-outlined text-xl">arrow_forward</span></button>
              <button onClick={() => navigate('/mart')} className="w-full sm:w-auto bg-transparent text-[#FF5C2F] border-2 border-[#FF5C2F] hover:bg-[#FF5C2F] hover:text-white transition-all rounded-full px-8 sm:px-10 py-3 sm:py-4 text-[11px] tablet:text-sm font-black uppercase tracking-widest flex items-center justify-center gap-2">Visit Sana Mart<span className="material-symbols-outlined text-xl">shopping_bag</span></button>
            </motion.div>
          </motion.div>
          <FloatingParticles />
        </section>

        <section id="growth" className="bg-white py-10 sm:py-16 md:py-20 px-5 sm:px-7 md:px-8 overflow-hidden">
          <div className="max-w-[1200px] mx-auto">
            {/* Top label */}
            <Reveal>
              <div className="flex items-center gap-2 mb-6">
                <div className="w-2 h-2 rounded-full bg-primary" />
                <span className="text-[10px] font-black tracking-[0.3em] uppercase text-primary">
                  Now Live — 1st June 2026
                </span>
              </div>
            </Reveal>

            {/* Two column layout */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-20 items-start">
              {/* Left column */}
              <Reveal>
                <div>
                  <h2 className="font-headline text-[clamp(2.5rem,5vw,4.5rem)] font-black tracking-tight leading-[0.95] mb-6">
                    SME Growth<br/>
                    <span className="text-primary">Project.</span>
                  </h2>
                  <p className="text-[13px] font-bold tracking-[0.1em] uppercase text-black/40 mb-4">
                    A NEW STANDARD FOR HOW BUSINESSES GROW.
                  </p>
                  <p className="text-on-surface-dim text-lg leading-relaxed mb-8">
                    We are selecting a limited number of businesses ready to move from effort to structure, visibility and <span className="text-primary font-bold">sustainable growth.</span>
                  </p>

            {/* Four pillars */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 mb-8">
                    {[
                      { title: 'Strategy', desc: 'Build with purpose.' },
                      { title: 'Visibility', desc: 'Be seen by the right people.' },
                      { title: 'Growth', desc: 'Systems that drive results.' },
                      { title: 'Community', desc: 'Connect, learn and grow together.' },
                    ].map((item, index) => (
                      <div key={item.title} className="relative overflow-hidden p-4 md:p-5 rounded-2xl bg-primary/5 border border-primary/10 transition-all hover:shadow-[0_0_20px_rgba(255,20,147,0.1)]">
                        <BorderBeam delay={index * 2} />
                        <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center mb-3">
                          {item.title === 'Strategy' && (
                            <svg viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5} fill="none" className="w-6 h-6 text-primary">
                              <circle cx="12" cy="12" r="1.5" fill="currentColor" stroke="none" />
                              <circle cx="12" cy="12" r="5" />
                              <motion.circle
                                cx="12"
                                cy="12"
                                r="9"
                                initial={{ pathLength: 0 }}
                                animate={{ pathLength: 1 }}
                                transition={{ duration: 1.2, ease: "easeInOut" }}
                              />
                            </svg>
                          )}
                          {item.title === 'Visibility' && (
                            <svg viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5} fill="none" className="w-6 h-6 text-primary">
                              <path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7z" />
                              <motion.g
                                initial={{ scale: 0 }}
                                animate={{ scale: 1 }}
                                transition={{ duration: 0.8, ease: "easeOut" }}
                                style={{ transformOrigin: "12px 12px" }}
                              >
                                <motion.circle
                                  cx="12"
                                  cy="12"
                                  r="3"
                                  fill="currentColor"
                                  animate={{ scale: [0.9, 1.1, 0.9] }}
                                  transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
                                  style={{ transformOrigin: "12px 12px" }}
                                />
                              </motion.g>
                            </svg>
                          )}
                          {item.title === 'Growth' && (
                            <svg viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5} fill="none" className="w-6 h-6 text-primary">
                              <motion.path
                                d="M3 18L9 12L14 15L21 5"
                                initial={{ pathLength: 0 }}
                                animate={{ pathLength: 1 }}
                                transition={{ duration: 1, ease: "easeOut" }}
                              />
                              <motion.polyline
                                points="16 5 21 5 21 10"
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                transition={{ delay: 0.8, duration: 0.2 }}
                              />
                            </svg>
                          )}
                          {item.title === 'Community' && (
                            <svg viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5} fill="none" className="w-6 h-6 text-primary">
                              <motion.g
                                initial={{ x: -10, opacity: 0 }}
                                animate={{ x: 0, opacity: 1 }}
                                transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
                              >
                                <circle cx="8" cy="8" r="3" />
                                <path d="M3 19c0-3.5 2.5-6 5-6s5 2.5 5 6" />
                              </motion.g>
                              <motion.g
                                initial={{ x: 10, opacity: 0 }}
                                animate={{ x: 0, opacity: 1 }}
                                transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
                              >
                                <circle cx="16" cy="8" r="3" />
                                <path d="M11 19c0-3.5 2.5-6 5-6s5 2.5 5 6" />
                              </motion.g>
                            </svg>
                          )}
                        </div>
                        <div className="font-black text-[13px] uppercase tracking-[0.1em] mb-1">{item.title}</div>
                        <div className="text-[13px] text-black/50">{item.desc}</div>
                      </div>
                    ))}
                  </div>

                  {/* Limited spots banner */}
                  <div className="flex items-center gap-4 mb-8 text-black">
                    <div className="flex items-center justify-center text-primary flex-none">
                      <Lock size={22} className="stroke-[2.5]" />
                    </div>
                    <div>
                      <div className="font-black text-[13px] uppercase tracking-[0.1em] text-black">Limited Spots. High Impact.</div>
                      <div className="text-primary font-black text-[12px] uppercase tracking-[0.1em]">Not every business is ready.</div>
                    </div>
                  </div>

                  {/* Learn More Button */}
                  <div className="mb-8">
                    <button
                      onClick={() => setShowSMEInfo(true)}
                      className="border-2 border-primary text-primary rounded-full px-6 py-2.5 text-[11px] font-black uppercase tracking-widest hover:bg-primary hover:text-white transition-all cursor-pointer"
                    >
                      Learn About The Programme →
                    </button>
                  </div>

                  <p className="font-black text-[13px] tracking-[0.15em] uppercase text-black/35">
                    WE GROW. YOU GROW. <span className="text-primary">ZAMBIA GROWS.</span>
                  </p>
                </div>
              </Reveal>

              {/* Right column — interest form */}
              <Reveal delay={0.2}>
                <div className="bg-surface-low rounded-[2rem] p-8 md:p-10 border border-primary/10 shadow-sm">
                  <div className="mb-6">
                    <span className="text-[10px] font-black tracking-[0.3em] uppercase text-primary">Are You Ready?</span>
                    <h3 className="font-headline text-3xl font-black mt-2 tracking-tight">Register Your Interest</h3>
                    <p className="text-black/45 text-sm mt-2">Join the waitlist for early access. Limited spots available.</p>
                  </div>

                  {/* Form — use React state, no html form tag */}
                  {smeSubmitted ? (
                    <div className="text-center py-10">
                      <div className="text-5xl mb-4">✅</div>
                      <div className="font-black text-lg text-primary uppercase">You're Registered!</div>
                      <div className="text-black/50 mt-2">We'll be in touch soon.</div>
                    </div>
                  ) : (
                    <div className="flex flex-col gap-4">
                      <input
                        type="text"
                        placeholder="Business Name"
                        value={smeForm.business}
                        onChange={e => setSmeForm(f => ({ ...f, business: e.target.value }))}
                        className="bg-white border border-black/10 rounded-xl px-5 py-4 text-sm outline-none focus:ring-2 ring-primary/20 transition-all"
                      />
                      <input
                        type="text"
                        placeholder="Your Name"
                        value={smeForm.name}
                        onChange={e => setSmeForm(f => ({ ...f, name: e.target.value }))}
                        className="bg-white border border-black/10 rounded-xl px-5 py-4 text-sm outline-none focus:ring-2 ring-primary/20 transition-all"
                      />
                      <input
                        type="email"
                        placeholder="Email Address"
                        value={smeForm.email}
                        onChange={e => setSmeForm(f => ({ ...f, email: e.target.value }))}
                        className="bg-white border border-black/10 rounded-xl px-5 py-4 text-sm outline-none focus:ring-2 ring-primary/20 transition-all"
                      />
                      <input
                        type="tel"
                        placeholder="Phone Number"
                        value={smeForm.phone}
                        onChange={e => setSmeForm(f => ({ ...f, phone: e.target.value }))}
                        className="bg-white border border-black/10 rounded-xl px-5 py-4 text-sm outline-none focus:ring-2 ring-primary/20 transition-all"
                      />
                      <button
                        onClick={async () => {
                          if (!smeForm.business || !smeForm.name || !smeForm.email) return;
                          
                          try {
                            if (isSupabaseConfigured) {
                              const { error } = await supabase
                                .from('leads')
                                .insert([{
                                  business_name: smeForm.business,
                                  contact_name: smeForm.name,
                                  email: smeForm.email,
                                  phone: smeForm.phone,
                                  message: 'SME Growth Project Interest (Section)'
                                }]);
                              
                              if (!error) {
                                setSmeSubmitted(true);
                                trackEvent('lead_form_submit', { form_type: 'sme_newsletter', source: 'sana_media' });
                                return;
                              }
                            }
                          } catch (err) {
                            console.warn('Remote lead submit error:', err);
                          }
                          // Local fallback
                          try {
                            const localLeads = JSON.parse(localStorage.getItem('sana_local_leads') || '[]');
                            localLeads.push({
                              business_name: smeForm.business,
                              contact_name: smeForm.name,
                              email: smeForm.email,
                              phone: smeForm.phone,
                              message: 'SME Growth Project Interest (Section)',
                              created_at: new Date().toISOString()
                            });
                            localStorage.setItem('sana_local_leads', JSON.stringify(localLeads));
                          } catch (e) {
                            console.warn('Local storage error:', e);
                          }
                          setSmeSubmitted(true);
                          trackEvent('lead_form_submit', { form_type: 'sme_newsletter', source: 'sana_media' });
                        }}
                        className="bg-primary text-white border-none rounded-full py-4 text-[12px] font-black tracking-[0.2em] uppercase cursor-pointer shadow-[0_8px_24px_rgba(255,20,147,0.3)] hover:brightness-110 active:scale-95 transition-all mt-2"
                      >
                        Register My Interest →
                      </button>

                      {/* Direct contact */}
                      <div className="border-t border-black/5 pt-6 flex flex-col gap-3">
                        <p className="text-[11px] font-black tracking-[0.2em] uppercase text-black/35">Or reach us directly</p>
                        <a 
                          href="mailto:info@sanamedia.co.zm" 
                          onClick={() => trackEvent('email_click', { location: 'contact_section' })}
                          className="flex items-center gap-2.5 text-primary font-bold text-sm hover:underline"
                        >
                          <Mail size={16} className="text-primary stroke-[2.5]" />
                          <span>info@sanamedia.co.zm</span>
                        </a>
                        <a 
                          href="tel:+260762743458" 
                          onClick={() => trackEvent('call_click', { location: 'contact_section' })}
                          className="flex items-center gap-2.5 text-black font-bold text-sm hover:underline"
                        >
                          <Phone size={16} className="text-black stroke-[2.5]" />
                          <span>+260 762 743 458</span>
                        </a>
                      </div>
                    </div>
                  )}
                </div>
              </Reveal>
            </div>
          </div>
        </section>

        <section id="about" className="py-10 sm:py-20 md:py-32 bg-surface-low overflow-hidden">
          <div className="max-w-7xl mx-auto px-5 sm:px-7 md:px-8 grid md:grid-cols-2 gap-20 items-center">
            <Reveal><div className="space-y-8"><span className="text-[10px] uppercase tracking-[0.2em] font-black text-primary">About Sana Media</span><h2 className="font-headline text-4xl sm:text-5xl md:text-6xl font-extrabold tracking-tight leading-tight">Innovation Meets <span className="text-primary">Tradition</span><span className="text-primary">.</span></h2><div className="space-y-6 text-on-surface-dim text-lg leading-relaxed"><p><PinkDotText text="Founded in January 2019 in Johannesburg, South Africa, Sana Media Marketing relocated to Lusaka, Zambia later that year. Our mission is to bring social innovation to the forefront by implementing strategic marketing solutions tailored to each client's unique needs." /></p><p><PinkDotText text="We believe every business deserves a unique presence that resonates with its audience. Our team of highly motivated, creative professionals executes strategies with purpose and precision — translating your brand vision to the world with vibrance and enthusiasm." /></p></div><div className="grid grid-cols-3 gap-6 pt-4">{[{ val: 2019, label: 'Founded', isYear: true },{ val: 20, label: 'Clients', plus: true },{ val: 2, label: 'Countries' }].map((stat) => (<div key={stat.label} className="text-center p-3 sm:p-5 md:p-6 rounded-3xl ghost bg-surface-mid min-w-0 overflow-hidden flex flex-col items-center justify-center gap-1"><div className="font-headline text-2xl sm:text-3xl md:text-3xl font-black text-primary"><CountUp end={stat.val} suffix={stat.plus ? '+' : ''} /></div><div className="text-[9px] sm:text-[10px] md:text-[10px] leading-tight break-words text-center uppercase tracking-widest font-bold text-on-surface-dim">{stat.label}</div></div>))}</div></div></Reveal>
            <Reveal delay={0.2}><div className="space-y-6"><div className="p-8 rounded-[2rem] ghost bg-surface-mid card"><div className="flex items-start gap-6"><div className="flex items-center justify-center flex-none pt-1"><span className="material-symbols-outlined text-3xl text-primary" style={{ fontVariationSettings: "'FILL' 1" }}>visibility</span></div><div><h3 className="font-headline font-bold text-xl mb-3">Our Vision</h3><p className="text-on-surface-dim leading-relaxed">To become the most trusted and beloved marketing service provider, embodying excellence and creativity in every project we deliver.</p></div></div></div><div className="p-8 rounded-[2rem] ghost bg-surface-mid card"><div className="flex items-start gap-6"><div className="flex items-center justify-center flex-none pt-1"><span className="material-symbols-outlined text-3xl text-primary" style={{ fontVariationSettings: "'FILL' 1" }}>rocket_launch</span></div><div><h3 className="font-headline font-bold text-xl mb-3">Our Mission</h3><p className="text-on-surface-dim leading-relaxed">To deliver world-class marketing services that empower brands to grow and thrive, fostering an ongoing cycle of learning and development.</p></div></div></div><div className="grid grid-cols-3 gap-4">{[{ icon: 'star', label: 'Excellence' },{ icon: 'handshake', label: 'Integrity' },{ icon: 'verified', label: 'Accountability' }].map((item) => (<div key={item.label} className="p-5 rounded-2xl text-center ghost bg-surface-mid card"><span className="material-symbols-outlined text-3xl text-primary" style={{ fontVariationSettings: "'FILL' 1" }}>{item.icon}</span><div className="text-xs font-bold mt-2 uppercase tracking-tighter">{item.label}</div></div>))}</div></div></Reveal>
          </div>
        </section>

        <section id="services" className="py-10 sm:py-20 md:py-32 bg-surface overflow-hidden">
          <div className="max-w-7xl mx-auto px-5 sm:px-7 md:px-8">
            <Reveal><div className="mb-16 text-center space-y-4"><span className="text-[10px] uppercase tracking-[0.2em] font-black text-primary">What We Do</span><h2 className="font-headline text-4xl sm:text-5xl md:text-6xl font-extrabold tracking-tight underline-reveal">Our Services<span className="text-primary">.</span></h2></div></Reveal>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
              {services.map((s, i) => (
                <Reveal 
                  key={s.title} 
                  delay={i * 0.1} 
                  y={30}
                >
                  <div
                    onClick={
                      s.mart
                        ? () => navigate('/mart')
                        : s.rsvp
                        ? () => {
                            trackEvent('service_click', { service: 'rsvp_wedding_websites' });
                            const msg = encodeURIComponent("Hi Sana Media! I'm interested in an RSVP & Wedding Website. Could you share more details and sample sites?");
                            window.open(`https://wa.me/260762743458?text=${msg}`, '_blank');
                          }
                        : undefined
                    }
                    role={s.mart || s.rsvp ? 'button' : undefined}
                    tabIndex={s.mart || s.rsvp ? 0 : undefined}
                    onKeyDown={
                      s.mart
                        ? (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); navigate('/mart'); } }
                        : s.rsvp
                        ? (e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              trackEvent('service_click', { service: 'rsvp_wedding_websites' });
                              const msg = encodeURIComponent("Hi Sana Media! I'm interested in an RSVP & Wedding Website. Could you share more details and sample sites?");
                              window.open(`https://wa.me/260762743458?text=${msg}`, '_blank');
                            }
                          }
                        : undefined
                    }
                    className={`p-10 rounded-[2.5rem] ghost card h-full flex flex-col transition-all duration-500 hover:-translate-y-2 ${
                      s.mart
                        ? 'bg-gradient-to-br from-[#FF5C2F] to-[#FF3D00] border-transparent cursor-pointer'
                        : s.rsvp
                        ? 'bg-gradient-to-br from-[#ff1493] via-[#ff2a9b] to-[#cc0070] border-transparent cursor-pointer shadow-[0_10px_35px_rgba(255,20,147,0.22)]'
                        : s.highlight
                        ? 'bg-gradient-to-br from-primary/20 to-primary-light/10 border-primary/20'
                        : 'bg-surface-low'
                    }`}
                  >
                    <div className="flex items-center mb-8">
                      <span className={`material-symbols-outlined text-4xl ${s.mart || s.rsvp ? 'text-white' : 'text-primary'}`} style={{ fontVariationSettings: "'FILL' 1" }}>{s.icon}</span>
                    </div>
                    <h3 className={`font-headline font-bold text-2xl mb-4 uppercase tracking-tight ${s.mart || s.rsvp ? 'text-white' : ''}`}>{s.title}</h3>
                    <p className={`leading-relaxed text-lg ${s.mart || s.rsvp ? 'text-white/85' : 'text-on-surface-dim'}`}>{s.desc}</p>

                    {s.mart && (
                      <div className="mt-auto pt-8 flex items-center">
                        <span className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-white text-[#FF5C2F] font-headline font-bold text-xs uppercase tracking-wider shadow-sm hover:shadow-md hover:bg-neutral-50 transition-all">
                          <span>Visit Sana Mart</span>
                          <span className="material-symbols-outlined text-base">shopping_bag</span>
                        </span>
                      </div>
                    )}

                    {s.rsvp && (
                      <div className="mt-auto pt-8 flex items-center">
                        <span className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-white text-primary font-headline font-bold text-xs uppercase tracking-wider shadow-sm hover:shadow-md hover:bg-neutral-50 transition-all">
                          <span>Get Your Site</span>
                          <span className="material-symbols-outlined text-base">arrow_forward</span>
                        </span>
                      </div>
                    )}
                  </div>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        <section className="py-10 sm:py-20 md:py-32 bg-surface-low overflow-hidden">
          <div className="max-w-7xl mx-auto px-5 sm:px-7 md:px-8 grid md:grid-cols-2 gap-20 items-center">
            <Reveal><div className="space-y-8"><span className="text-[10px] uppercase tracking-[0.2em] font-black text-primary">Why Choose Us</span><h2 className="font-headline text-4xl sm:text-5xl md:text-6xl font-extrabold tracking-tight leading-tight">Your Brand<span className="text-primary">.</span> <span className="text-primary">Our Obsession.</span></h2><p className="text-on-surface-dim text-lg leading-relaxed"><PinkDotText text="The ultimate purpose of integrating a Sana teammate into your routine is to build a dedicated fan base for your product or service, enhancing awareness and exposure — leading to greater sales and business growth." /></p><div className="space-y-5">{[{ title: 'Pan-African Vision', desc: 'Currently serving Zambia and South Africa, with expanding reach across the continent.' },{ title: 'CSR-Driven', desc: 'We actively engage with community support initiatives and help integrate CSR into your brand strategy.' },{ title: 'Full-Spectrum Agency', desc: 'From digital to print, TV to SMS — one team handles everything, keeping your brand consistent.' }].map((item) => (<div key={item.title} className="flex items-start gap-5"><div className="w-10 h-10 rounded-full flex items-center justify-center flex-none mt-1 bg-primary/15"><span className="material-symbols-outlined text-xl text-primary" style={{ fontVariationSettings: "'FILL' 1" }}>check</span></div><div><div className="font-bold text-lg mb-1">{item.title}</div><div className="text-on-surface-dim">{item.desc}</div></div></div>))}</div></div></Reveal>
            <div className="grid grid-cols-2 gap-6">{[{ val: 7, label: 'Years in Market', dark: true },{ val: 20, label: 'Happy Clients', dark: false, plus: true },{ val: 9, label: 'Service Lines', dark: false, plus: true },{ val: 2, label: 'Countries', dark: true }].map((stat, i) => (<Reveal key={stat.label} delay={i * 0.1}><div className={`p-8 rounded-[2.5rem] flex flex-col items-center justify-center text-center aspect-square card ${stat.dark ? 'ghost bg-surface-mid' : 'bg-primary'}`}><div className={`font-headline text-5xl font-black mb-2 ${stat.dark ? 'text-primary' : 'text-white'}`}><CountUp end={stat.val} suffix={stat.plus ? '+' : ''} /></div><div className={`text-xs uppercase tracking-widest font-bold ${stat.dark ? 'text-on-surface-dim' : 'text-white/80'}`}>{stat.label}</div></div></Reveal>))}</div>
          </div>
        </section>

        <section id="clients" className="py-10 sm:py-20 md:py-32 bg-surface overflow-hidden">
          <div className="max-w-7xl mx-auto px-5 sm:px-7 md:px-8">
            <Reveal><div className="mb-16 text-center space-y-4"><span className="text-[10px] uppercase tracking-[0.2em] font-black text-primary">Trusted By</span><h2 className="font-headline text-4xl sm:text-5xl md:text-6xl font-extrabold tracking-tight underline-reveal">Our Clients<span className="text-primary">.</span></h2></div></Reveal>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-6">
              {clients.map((client, i) => {
                const rowIndex = Math.floor(i / 5);
                return (
                  <Reveal key={client} delay={rowIndex * 0.1 + (i % 5) * 0.06} y={15}>
                    <div className="px-6 py-8 rounded-[1.5rem] ghost bg-surface-low flex items-center justify-center text-center card min-h-[100px] border border-black/[0.03]">
                      <span className="text-sm sm:text-base md:text-base font-bold text-on-surface-dim uppercase tracking-wider">{client}</span>
                    </div>
                  </Reveal>
                );
              })}
            </div>
          </div>
        </section>

        <section id="internship" className="py-10 sm:py-20 md:py-32 bg-surface">
          <div className="max-w-7xl mx-auto px-5 sm:px-7 md:px-8 grid md:grid-cols-2 gap-20 items-center">
            <Reveal><div className="space-y-8"><span className="text-[10px] uppercase tracking-[0.2em] font-black text-primary">CSR Initiative</span><h2 className="font-headline text-4xl sm:text-5xl md:text-6xl font-extrabold tracking-tight leading-tight">SMM <span className="text-primary">Internship</span> Program<span className="text-primary">.</span></h2><p className="text-on-surface-dim text-lg leading-relaxed"><PinkDotText text="Empowering the next generation of Zambian business leaders. Our SMM Internship Program is designed for 3rd and 4th-year business students — providing practical training in branding, marketing, supply chain, and distributorship." /></p><div className="space-y-4">{['Flexible durations: 3, 6, or 12 months','Learn from industry experts in a real environment','Earn a certificate upon completion','Opportunity to become an authorized Sana-Media distributor'].map((text, i) => (<div key={i} className="flex items-center gap-4"><span className="w-8 h-8 rounded-full flex items-center justify-center flex-none text-sm font-black text-white bg-primary">{i + 1}</span><span className="text-base font-semibold">{text}</span></div>))}</div><button onClick={() => { setNavActiveIndex(3); setTimeout(() => document.getElementById('contact')?.scrollIntoView({ behavior: 'smooth' }), 100); }} className="inline-flex items-center gap-3 px-10 py-5 rounded-full font-bold btn bg-primary text-white shadow-[0_6px_24px_rgba(255,20,147,0.3)]">Apply for Internship<span className="material-symbols-outlined">arrow_forward</span></button></div></Reveal>
            <div className="grid grid-cols-2 gap-6"><Reveal delay={0.2}><div className="p-10 rounded-[3rem] ghost bg-surface-mid card text-center col-span-2"><span className="material-symbols-outlined text-7xl mb-6 text-primary" style={{ fontVariationSettings: "'FILL' 1" }}>school</span><div className="font-headline text-3xl font-black mb-2">For 3rd & 4th Year</div><div className="text-on-surface-dim text-lg">Business students across Zambia</div></div></Reveal><Reveal delay={0.3}><div className="p-8 rounded-[2.5rem] bg-primary card text-center"><div className="font-headline text-4xl font-black text-white">3</div><div className="text-xs font-bold text-white/80 mt-2 uppercase tracking-widest">Month Program</div></div></Reveal><Reveal delay={0.4}><div className="p-8 rounded-[2.5rem] bg-primary card text-center"><div className="font-headline text-4xl font-black text-white">12</div><div className="text-xs font-bold text-white/80 mt-2 uppercase tracking-widest">Month Program</div></div></Reveal></div>
          </div>
        </section>

        <section id="contact" className="py-10 sm:py-20 md:py-32 bg-surface-low">
          <div className="max-w-4xl mx-auto px-5 sm:px-7 md:px-8 text-center space-y-10">
            <Reveal><div className="space-y-6"><span className="text-[10px] uppercase tracking-[0.2em] font-black text-primary">Let's Work Together</span><h2 className="font-headline text-4xl sm:text-6xl md:text-7xl font-extrabold tracking-tight leading-none">Ready to <span className="text-primary">Elevate</span><br/>Your Brand<span className="text-primary">?</span></h2><p className="text-on-surface-dim text-lg sm:text-xl md:text-xl max-w-2xl mx-auto"><PinkDotText text="We're based in Lusaka, Zambia and ready to help your brand grow. Reach out today." /></p></div></Reveal>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 text-left">{[{ icon: 'phone', label: 'Call Us', val: '+260 762 743 458', href: 'tel:+260762743458' },{ icon: 'mail', label: 'Email', val: 'info@sanamedia.co.zm', href: 'mailto:info@sanamedia.co.zm' },{ icon: 'location_on', label: 'Address', val: '9th Floor, Sunshare Tower, Lusaka', href: '#' }].map((item, i) => (<Reveal key={item.label} delay={i * 0.1}><a href={item.href} onClick={() => { if (item.href.startsWith('tel:')) trackEvent('call_click', { location: 'contact_section' }); if (item.href.startsWith('mailto:')) trackEvent('email_click', { location: 'contact_section' }); }} className="p-8 rounded-[2rem] ghost bg-surface card flex items-center gap-5"><span className="material-symbols-outlined text-3xl text-primary" style={{ fontVariationSettings: "'FILL' 1" }}>{item.icon}</span><div><div className="text-[10px] uppercase tracking-widest font-bold text-on-surface-dim">{item.label}</div><div className="font-bold text-base mt-1">{item.val}</div></div></a></Reveal>))}</div>
            
            <Reveal delay={0.2}>
              <div className="p-8 sm:p-10 md:p-12 rounded-[2rem] ghost bg-surface card text-left">
                <AnimatePresence mode="wait">
                  {formState.submitted ? (
                    <motion.div 
                      key="success"
                      initial={{ opacity: 0, scale: 0.9 }}
                      animate={{ opacity: 1, scale: 1 }}
                      className="py-12 flex flex-col items-center text-center gap-4"
                    >
                      <div className="w-20 h-20 rounded-full bg-primary/10 flex items-center justify-center text-primary mb-2">
                        <span className="material-symbols-outlined text-5xl" style={{ fontVariationSettings: "'FILL' 1" }}>check_circle</span>
                      </div>
                      <h3 className="text-3xl font-headline font-black uppercase text-primary tracking-tight">Message Sent!</h3>
                      <p className="text-on-surface-dim max-w-xs">We'll get back to you within 24 hours.</p>
                    </motion.div>
                  ) : (
                    <motion.form 
                      key="form"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      onSubmit={handleContactSubmit}
                      className="space-y-6"
                    >
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div className="space-y-2">
                          <label className="text-[10px] uppercase font-black tracking-widest text-on-surface-dim ml-4">Full Name</label>
                          <input 
                            type="text" 
                            className={`bg-surface-mid border-none rounded-2xl px-6 py-4 text-sm w-full outline-none focus:ring-2 transition-all ${formErrors.name ? 'ring-2 ring-red-500' : 'ring-primary/50'}`}
                            placeholder="John Doe"
                            value={formState.name}
                            onChange={e => setFormState({...formState, name: e.target.value})}
                          />
                        </div>
                        <div className="space-y-2">
                          <label className="text-[10px] uppercase font-black tracking-widest text-on-surface-dim ml-4">Email Address</label>
                          <input 
                            type="email" 
                            className={`bg-surface-mid border-none rounded-2xl px-6 py-4 text-sm w-full outline-none focus:ring-2 transition-all ${formErrors.email ? 'ring-2 ring-red-500' : 'ring-primary/50'}`}
                            placeholder="john@example.com"
                            value={formState.email}
                            onChange={e => setFormState({...formState, email: e.target.value})}
                          />
                        </div>
                      </div>
                      <div className="space-y-2">
                        <label className="text-[10px] uppercase font-black tracking-widest text-on-surface-dim ml-4">Service Interest</label>
                        <select 
                          className="bg-surface-mid border-none rounded-2xl px-6 py-4 text-sm w-full outline-none focus:ring-2 ring-primary/50 transition-all appearance-none cursor-pointer"
                          value={formState.service}
                          onChange={e => setFormState({...formState, service: e.target.value})}
                        >
                          {['Social Media Management', 'Brand Development', 'Cinematography', 'Web Services', 'Graphic Design & Print', 'Bulk SMS', 'Exclusive Brand Distribution', 'Sana Mart', 'RSVP & Wedding Websites', 'Other'].map(opt => (
                            <option key={opt} value={opt}>{opt}</option>
                          ))}
                        </select>
                      </div>
                      <div className="space-y-2">
                        <label className="text-[10px] uppercase font-black tracking-widest text-on-surface-dim ml-4">Message</label>
                        <textarea 
                          rows={4}
                          className={`bg-surface-mid border-none rounded-2xl px-6 py-4 text-sm w-full outline-none focus:ring-2 transition-all resize-none ${formErrors.message ? 'ring-2 ring-red-500' : 'ring-primary/50'}`}
                          placeholder="How can we help your brand?"
                          value={formState.message}
                          onChange={e => setFormState({...formState, message: e.target.value})}
                        />
                      </div>
                      <button 
                        disabled={formState.loading}
                        type="submit"
                        className={`w-full py-5 rounded-full font-bold text-white shadow-lg flex items-center justify-center gap-3 transition-all ${formState.loading ? 'bg-primary/50' : 'bg-primary hover:shadow-[0_8px_30px_rgba(255,20,147,0.4)]'}`}
                      >
                        {formState.loading ? (
                          <motion.span 
                            animate={{ rotate: 360 }}
                            transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
                            className="material-symbols-outlined"
                          >
                            sync
                          </motion.span>
                        ) : null}
                        {formState.loading ? 'Sending...' : 'Send Message →'}
                      </button>
                    </motion.form>
                  )}
                </AnimatePresence>
              </div>
            </Reveal>

            <Reveal delay={0.3}><div className="flex flex-col sm:flex-row gap-4 justify-center pt-4"><a href="https://www.facebook.com/share/1H9s5rSoSQ/" target="_blank" onClick={() => trackEvent('social_click', { platform: 'facebook', location: 'footer' })} className="px-10 py-5 rounded-full font-bold btn bg-primary text-white shadow-lg flex items-center justify-center gap-3"><span className="material-symbols-outlined text-2xl">thumb_up</span>Visit Sana Mart on Facebook</a><a href="https://www.instagram.com/sana_mediamarketing?igsh=M3dqY2t6c3RyaTh1" target="_blank" onClick={() => trackEvent('social_click', { platform: 'instagram', location: 'footer' })} className="px-10 py-5 rounded-full font-bold btn ghost bg-surface-mid flex items-center justify-center gap-3"><span className="material-symbols-outlined text-2xl">photo_camera</span>Follow on Instagram</a></div></Reveal>
          </div>
        </section>
      </main>

      <footer className="bg-surface-low py-20 pb-32 md:pb-20 border-t border-black/5">
        <div className="max-w-7xl mx-auto px-5 md:px-8 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-12">
          <div className="space-y-6">
            {logoReady ? <Logo customSrc={mediaLogoPreview} size="sm" mode="media" /> : <div style={{ height: '32px', width: 'auto' }} />}
            <p className="text-on-surface-dim text-sm leading-relaxed">Elite digital marketing and brand development. Serving Zambia & South Africa since 2019.</p>
            <div className="flex gap-4">
              <a 
                href="https://www.facebook.com/share/1H9s5rSoSQ/" 
                target="_blank" 
                rel="noopener noreferrer" 
                onClick={() => trackEvent('social_click', { platform: 'facebook', location: 'footer' })}
                className="w-12 h-12 rounded-full ghost bg-surface-mid flex items-center justify-center card"
              >
                <span className="material-symbols-outlined text-primary">thumb_up</span>
              </a>
              <a 
                href="https://www.instagram.com/sana_mediamarketing?igsh=M3dqY2t6c3RyaTh1" 
                target="_blank" 
                rel="noopener noreferrer" 
                onClick={() => trackEvent('social_click', { platform: 'instagram', location: 'footer' })}
                className="w-12 h-12 rounded-full ghost bg-surface-mid flex items-center justify-center card"
              >
                <span className="material-symbols-outlined text-primary">photo_camera</span>
              </a>
            </div>
          </div>
          <div><h4 className="text-[10px] uppercase tracking-widest font-bold text-black mb-6">Services</h4><nav className="flex flex-col gap-4 text-sm text-on-surface-dim">{['Social Media Management','Brand Development','Cinematography','Web Services'].map(link => (<button key={link} onClick={() => { setNavActiveIndex(1); setTimeout(() => document.getElementById('services')?.scrollIntoView({ behavior: 'smooth' }), 100); }} className="hover:text-primary transition-colors text-left">{link}</button>))}</nav></div>
          <div><h4 className="text-[10px] uppercase tracking-widest font-bold text-black mb-6">Company</h4><nav className="flex flex-col gap-4 text-sm text-on-surface-dim"><button onClick={() => { setNavActiveIndex(0); window.scrollTo({ top: 0, behavior: 'smooth' }); }} className="hover:text-primary transition-colors text-left">About Us</button><button onClick={() => { setNavActiveIndex(0); setTimeout(() => document.getElementById('clients')?.scrollIntoView({ behavior: 'smooth' }), 100); }} className="hover:text-primary transition-colors text-left">Our Clients</button><button onClick={() => { setNavActiveIndex(0); setTimeout(() => document.getElementById('internship')?.scrollIntoView({ behavior: 'smooth' }), 100); }} className="hover:text-primary transition-colors text-left">Internship Program</button><button onClick={() => { setNavActiveIndex(3); setTimeout(() => document.getElementById('contact')?.scrollIntoView({ behavior: 'smooth' }), 100); }} className="hover:text-primary transition-colors text-left">Contact</button></nav></div>
          <div className="space-y-6">
            <h4 className="text-[10px] uppercase tracking-widest font-bold text-black mb-6">Newsletter</h4>
            <p className="text-sm text-on-surface-dim">Stay updated with Sana Media news and Mart drops.</p>
            <AnimatePresence mode="wait">
              {isNewsletterSubmitted ? (
                <motion.div 
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="px-6 py-3 rounded-full bg-primary/10 border border-primary/20 text-primary text-xs font-bold text-center"
                >
                  Thanks! We'll be in touch.
                </motion.div>
              ) : (
                <motion.div exit={{ opacity: 0, y: -10 }} className="flex gap-2">
                  <input 
                    className={`bg-surface-high border-none rounded-full px-6 py-3 text-sm w-full outline-none focus:ring-2 transition-all ${newsletterError ? 'ring-2 ring-red-500' : 'ring-primary/50'}`} 
                    placeholder="your@email.com" 
                    type="email" 
                    value={newsletterEmail}
                    onChange={(e) => {
                      setNewsletterEmail(e.target.value);
                      if (newsletterError) setNewsletterError(false);
                    }}
                  />
                  <button 
                    onClick={async () => {
                      const emailToSubmit = newsletterEmail.trim();
                      if (!emailToSubmit) {
                        setNewsletterError(true);
                        return;
                      }
                      
                      try {
                        if (isSupabaseConfigured) {
                          const { error } = await supabase
                            .from('leads')
                            .insert([{
                              email: emailToSubmit,
                              contact_name: 'Newsletter Subscriber',
                              message: 'Newsletter Sign-up (Footer)'
                            }]);
                          if (error) console.warn('Supabase newsletter warning:', error);
                        } else {
                          const localLeads = JSON.parse(localStorage.getItem('sana_local_leads') || '[]');
                          localLeads.push({
                            email: emailToSubmit,
                            contact_name: 'Newsletter Subscriber',
                            message: 'Newsletter Sign-up (Footer)',
                            created_at: new Date().toISOString()
                          });
                          localStorage.setItem('sana_local_leads', JSON.stringify(localLeads));
                        }

                        setIsNewsletterSubmitted(true);
                        setNewsletterEmail('');
                        trackEvent('lead_form_submit', { form_type: 'sme_newsletter', source: 'sana_media' });
                      } catch (err) {
                        console.warn('Newsletter Sign-up fallback:', err);
                        try {
                          const localLeads = JSON.parse(localStorage.getItem('sana_local_leads') || '[]');
                          localLeads.push({
                            email: emailToSubmit,
                            contact_name: 'Newsletter Subscriber',
                            message: 'Newsletter Sign-up (Footer)',
                            created_at: new Date().toISOString()
                          });
                          localStorage.setItem('sana_local_leads', JSON.stringify(localLeads));
                        } catch (e) {
                          console.warn('Local storage error:', e);
                        }
                        setIsNewsletterSubmitted(true);
                        setNewsletterEmail('');
                        trackEvent('lead_form_submit', { form_type: 'sme_newsletter', source: 'sana_media' });
                      }
                    }}
                    className="w-12 h-12 flex-none rounded-full flex items-center justify-center btn bg-primary shadow-lg"
                  >
                    <span className="material-symbols-outlined text-white text-xl">send</span>
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
        <div className="max-w-7xl mx-auto px-5 md:px-8 mt-20 pt-8 flex flex-col md:flex-row justify-between items-center gap-6 text-[10px] text-on-surface-dim font-bold uppercase tracking-[0.2em] border-t border-black/5">
          <button onClick={() => setIsAdminOpen(true)} className="text-left font-inherit bg-transparent p-0 border-none cursor-default focus:outline-none">© 2026 Sana Media Marketing. Lusaka, Zambia. Designed and Created by Mupenda Chama.</button>
          <div className="flex gap-8">
            <a href="mailto:info@sanamedia.co.zm" onClick={() => trackEvent('email_click', { location: 'contact_section' })} className="hover:text-primary transition-colors">info@sanamedia.co.zm</a>
            <a href="#" className="hover:text-primary transition-colors">Privacy Policy</a>
          </div>
        </div>
      </footer>

      <nav className="md:hidden fixed bottom-0 left-0 w-full z-50 p-4 pb-8 tablet:p-6">
        <div className="max-w-md tablet:max-w-xl mx-auto rounded-full px-6 py-3 tablet:px-10 tablet:py-5 flex justify-between items-center bg-surface-low/90 backdrop-blur-2xl border border-black/10 shadow-2xl">
          {navItems.map((item, index) => (
            <button key={item.id} onClick={item.onClick} className="flex flex-col items-center gap-1 group">
              <span className={`material-symbols-outlined text-2xl tablet:text-3xl transition-colors ${navActiveIndex === index ? 'text-primary' : 'text-on-surface-dim group-hover:text-primary'}`} style={{ fontVariationSettings: navActiveIndex === index ? "'FILL' 1" : "" }}>
                {item.id === 'home' ? 'home' : 
                 item.id === 'growth' ? 'trending_up' : 
                 item.id === 'services' ? 'design_services' : 
                 item.id === 'mart' ? 'shopping_bag' : 'phone'}
              </span>
              <span className={`text-[8px] tablet:text-[10px] truncate max-w-[48px] tablet:max-w-[64px] text-center uppercase tracking-widest font-bold transition-colors ${navActiveIndex === index ? 'text-primary' : 'text-on-surface-dim group-hover:text-primary'}`}>{item.id === 'growth' ? 'Growth' : item.label}</span>
            </button>
          ))}
        </div>
      </nav>

      <AnimatePresence>
        {showSMEModal && (
          <SMEProjectModal 
            onClose={() => {
              setShowSMEModal(false);
              localStorage.setItem('sana_sme_modal_seen', 'true');
            }} 
          />
        )}
        {showSMEInfo && (
          <SMEDetailsModal 
            onClose={() => setShowSMEInfo(false)} 
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {isAdminOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100000] flex items-center justify-center bg-black/90 backdrop-blur-xl p-0 md:p-10"
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-white w-full h-full md:h-auto md:max-w-3xl md:max-h-[90vh] md:rounded-[3rem] shadow-2xl relative overflow-y-auto flex flex-col p-8 md:p-12"
            >
              <button 
                onClick={() => { setIsAdminOpen(false); setAdminAuthed(false); setAdminPassword(''); }}
                className="absolute top-6 right-6 w-10 h-10 flex items-center justify-center rounded-full hover:bg-black/5 transition-colors z-10"
              >
                <X className="w-5 h-5 text-gray-400" />
              </button>

              {!adminAuthed ? (
                <div className="flex-1 flex flex-col items-center justify-center text-center space-y-8">
                  {logoReady ? <Logo customSrc={mediaLogoPreview} size="lg" mode="media" /> : <div style={{ height: '80px', width: 'auto' }} />}
                  <div className="space-y-2">
                    <h2 className="text-3xl font-headline font-black uppercase tracking-tighter">Media Admin<span className="text-primary">.</span></h2>
                    <p className="text-[10px] uppercase font-bold tracking-[0.4em] text-muted-foreground">Authorised Staff Only</p>
                  </div>
                  <div className="w-full max-w-sm space-y-4">
                    <input 
                      type="password" 
                      placeholder="ENTER ACCESS CODE"
                      className="w-full bg-surface-low border border-black/5 rounded-2xl px-6 py-5 text-center text-xl tracking-[0.4em] focus:ring-2 ring-primary outline-none"
                      value={adminPassword}
                      onChange={e => setAdminPassword(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          if (adminPassword === 'sana2026') {
                            setAdminAuthed(true);
                            setAdminError('');
                          } else {
                            setAdminError('Incorrect Access Code');
                          }
                        }
                      }}
                      autoFocus
                    />
                    {adminError && <p className="text-[10px] text-primary font-bold uppercase tracking-widest">{adminError}</p>}
                    <button 
                      type="button"
                      onClick={() => {
                        if (adminPassword === 'sana2026') {
                          setAdminAuthed(true);
                          setAdminError('');
                        } else {
                          setAdminError('Incorrect Access Code');
                        }
                      }}
                      className="w-full bg-black text-white py-5 rounded-2xl font-headline font-black text-xs uppercase tracking-[0.4em] hover:bg-primary transition-all"
                    >
                      Verify Access
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-8">
                  <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
                    <div className="space-y-1">
                        <h2 className="text-3xl font-headline font-black uppercase tracking-tighter">Site Controls<span className="text-primary">.</span></h2>
                        <p className="text-[10px] uppercase font-bold tracking-[0.4em] text-muted-foreground">Management Panel</p>
                    </div>
                    <div className="flex items-center gap-4">
                        <button
                            onClick={saveSettings}
                            disabled={!hasUnsavedChanges || isSavingSettings}
                            className={`px-8 py-3 rounded-2xl font-black text-[10px] uppercase tracking-widest transition-all shadow-lg flex items-center gap-2 ${
                                !hasUnsavedChanges || isSavingSettings 
                                    ? 'bg-black/10 text-black/20 cursor-not-allowed' 
                                    : 'bg-black text-white hover:bg-primary active:scale-95'
                            }`}
                        >
                            {isSavingSettings && <RefreshCw className="w-3.5 h-3.5 animate-spin" />}
                            <span>{isSavingSettings ? 'Saving...' : 'Save Changes'}</span>
                        </button>
                    </div>
                  </div>

                  {saveMessage && (
                    <motion.div 
                      initial={{ opacity: 0, y: -6 }}
                      animate={{ opacity: 1, y: 0 }}
                      className={`px-4 py-3 rounded-2xl text-xs font-semibold flex items-center gap-2.5 ${
                        saveStatusType === 'error'
                          ? 'bg-red-50 text-red-600 border border-red-200'
                          : saveStatusType === 'success'
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : 'bg-blue-50 text-blue-700 border border-blue-200'
                      }`}
                    >
                      {saveStatusType === 'error' ? (
                        <AlertCircle className="w-4 h-4 shrink-0 text-red-600" />
                      ) : saveStatusType === 'success' ? (
                        <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
                      ) : (
                        <RefreshCw className="w-4 h-4 shrink-0 animate-spin text-blue-600" />
                      )}
                      <span>{saveMessage}</span>
                    </motion.div>
                  )}

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {/* Media Logo Upload & Preview */}
                    <div className="bg-surface-low p-6 rounded-3xl border border-black/5 space-y-4 flex flex-col justify-between">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2.5">
                          <span className="material-symbols-outlined text-primary text-xl">image</span>
                          <h3 className="font-bold uppercase text-xs tracking-widest">Media Logo</h3>
                        </div>
                        {mediaLogoPreview && (
                          <button
                            type="button"
                            onClick={handleResetLogo}
                            className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground hover:text-red-500 transition-colors"
                          >
                            Reset to Default
                          </button>
                        )}
                      </div>

                      <div className="aspect-video bg-white rounded-2xl border border-black/5 overflow-hidden relative group flex items-center justify-center p-6">
                        <Logo customSrc={mediaLogoPreview} size="lg" mode="media" />
                        <label className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center cursor-pointer text-white text-[10px] font-black uppercase tracking-widest gap-2">
                          <span className="material-symbols-outlined text-2xl">upload</span>
                          <span>Change Logo</span>
                          <input 
                            type="file" 
                            className="hidden" 
                            accept="image/*" 
                            onChange={handleLogoUpload}
                          />
                        </label>
                      </div>

                      <div className="pt-1">
                        {mediaLogoFile ? (
                          <p className="text-[10px] font-bold text-amber-600 flex items-center gap-1.5">
                            <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" />
                            New file selected — will upload to Supabase Storage &apos;logos&apos; bucket on save
                          </p>
                        ) : mediaLogoPreview ? (
                          <p className="text-[10px] font-medium text-emerald-600 flex items-center gap-1.5">
                            <span className="w-2 h-2 rounded-full bg-emerald-500" />
                            Active logo from Supabase Storage
                          </p>
                        ) : (
                          <p className="text-[10px] text-muted-foreground">Default Sana Media brand logo active</p>
                        )}
                      </div>
                    </div>

                    {/* Supabase Storage Details */}
                    <div className="bg-surface-low p-6 rounded-3xl border border-black/5 space-y-4 flex flex-col justify-between">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Database className="w-4 h-4 text-primary" />
                          <h3 className="font-bold uppercase text-xs tracking-widest">Supabase Storage</h3>
                        </div>
                        <span className="text-[9px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-700 flex items-center gap-1">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                          logos bucket
                        </span>
                      </div>

                      <div className="space-y-3">
                        <div className="bg-white border border-black/5 rounded-2xl p-3 space-y-1">
                          <span className="text-[9px] uppercase font-bold text-muted-foreground tracking-wider block">Storage Target</span>
                          <p className="font-mono text-xs font-bold text-foreground">
                            Public Bucket: <span className="text-primary">logos</span>
                          </p>
                        </div>
                        <div className="bg-white border border-black/5 rounded-2xl p-3 space-y-1">
                          <span className="text-[9px] uppercase font-bold text-muted-foreground tracking-wider block">Active Public CDN URL</span>
                          <p className="font-mono text-[10px] text-muted-foreground truncate" title={mediaLogoPreview || 'Using default: sana-media-logo.png'}>
                            {mediaLogoPreview || 'Using default: sana-media-logo.png'}
                          </p>
                        </div>
                      </div>

                      <p className="text-[10px] text-muted-foreground leading-snug">
                        Logos upload directly to the public &apos;logos&apos; bucket in Supabase Storage. The public URL is saved to the settings table so all site visitors see the active logo.
                      </p>
                    </div>
                  </div>

                    <div className="bg-surface-low p-8 rounded-3xl border border-black/5 space-y-6 flex flex-col justify-center">
                      <div className="flex items-center gap-3">
                        <span className="material-symbols-outlined text-primary">analytics</span>
                        <h3 className="font-bold uppercase text-xs tracking-widest">SME Leads</h3>
                      </div>
                      <p className="text-[11px] text-muted-foreground leading-relaxed">Download all registered business interests from the SME Growth Project.</p>
                      <button 
                        onClick={async () => {
                          let allLeads: any[] = [];
                          try {
                            if (isSupabaseConfigured) {
                              const { data: leads, error } = await supabase
                                .from('leads')
                                .select('*')
                                .order('created_at', { ascending: false });
                              if (!error && leads) {
                                allLeads = [...leads];
                              }
                            }
                          } catch (e) {
                            console.warn('Remote leads export notice:', e);
                          }

                          try {
                            const localLeads = JSON.parse(localStorage.getItem('sana_local_leads') || '[]');
                            if (localLeads && localLeads.length > 0) {
                              allLeads = [...allLeads, ...localLeads];
                            }
                          } catch (e) {
                            console.warn('Local leads read notice:', e);
                          }

                          if (allLeads.length === 0) {
                            return alert('No leads currently available.');
                          }
                          
                          const csv = [
                            ['Business', 'Name', 'Email', 'Phone', 'Message', 'Date'],
                            ...allLeads.map((l: any) => [
                              l.business_name || 'N/A', 
                              l.contact_name || 'N/A', 
                              l.email || 'N/A', 
                              l.phone || 'N/A',
                              l.message || 'N/A',
                              l.created_at || new Date().toISOString()
                            ])
                          ].map(e => e.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(",")).join("\n");

                          const blob = new Blob([csv], { type: 'text/csv' });
                          const url = URL.createObjectURL(blob);
                          const a = document.createElement('a');
                          a.href = url;
                          a.download = `sana_leads_${new Date().toISOString().split('T')[0]}.csv`;
                          a.click();
                        }}
                        className="w-full py-4 bg-primary text-white rounded-2xl font-black text-[10px] uppercase tracking_widest shadow-lg"
                      >
                        Export CSV
                      </button>
                    </div>
                  </div>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
