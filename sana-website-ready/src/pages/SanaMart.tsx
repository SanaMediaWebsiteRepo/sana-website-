import React, { useEffect, useState, useRef, useCallback, useMemo } from 'react';
import { motion, useScroll, useTransform, useSpring, AnimatePresence } from 'motion/react';
import { useNavigate } from 'react-router-dom';
import { 
    ShoppingBag, 
    Search, 
    ArrowRight, 
    ChevronRight,
    ChevronLeft,
    Heart,
    MapPin,
    Phone,
    Mail,
    Globe,
    Instagram,
    Facebook,
    ArrowLeft,
    Plus,
    X,
    Lock,
    Upload,
    Eye,
    EyeOff,
    Settings,
    ZoomIn,
    ZoomOut,
    RotateCcw,
    Truck,
    ShieldCheck,
    MessageCircle,
    Calendar,
    CheckCircle,
    Sparkles,
    Star,
    ArrowUpRight,
    Image as ImageIcon,
    Trash2,
    Edit3,
    Check,
    RefreshCw,
    type LucideIcon
} from 'lucide-react';
import { FeatureCarousel } from '@/src/components/ui/feature-carousel';
import { ProductOfTheWeek, DEFAULT_FEATURED_PRODUCT } from '../components/mart/ProductOfTheWeek';
import { Logo } from '@/src/components/ui/Logo';
import { supabase, isSupabaseConfigured } from '@/src/lib/supabase';
import { AnnouncementBar } from '@/src/components/independence/AnnouncementBar';
import { isIndependenceCampaignActive } from '@/src/config/independenceCampaign';
import { IndependenceDayModal } from '@/src/components/independence/IndependenceDayModal';
import { 
    IndependencePromoBanner, 
    getSavedIndependenceItems, 
    type MerchItem, 
    DEFAULT_INDEPENDENCE_MERCH_ITEMS, 
    INDEPENDENCE_STORAGE_KEY 
} from '@/src/components/independence/IndependencePromoBanner';
import { INDEPENDENCE_IMAGES } from '@/src/assets/independenceImages';
import {
    SEASONAL_REGISTRY,
    SEASONAL_SECTION_KEYS,
    DEFAULT_SEASONAL_FLAGS,
    type SeasonalSectionKey,
    type SeasonalSectionContent,
    type SeasonalItem
} from '@/src/config/seasonalSections';
import { CalendarQuoteModal } from '@/src/components/seasonal/CalendarQuoteModal';
import { SeasonalAnnouncementBar } from '@/src/components/seasonal/SeasonalAnnouncementBar';
import { SeasonalPromoBanner } from '@/src/components/seasonal/SeasonalPromoBanner';
import { SeasonalSectionsManager } from '@/src/components/seasonal/SeasonalSectionsManager';

/* ── Helpers ──────────────────────────────────────── */

const getCartKey = (name: string) =>
  name.trim() ? `sana_mart_cart_${name.trim().toLowerCase().replace(/\s+/g, '_')}` : 'sana_mart_cart_guest';
const getWishlistKey = (name: string) =>
  name.trim() ? `sana_mart_wishlist_${name.trim().toLowerCase().replace(/\s+/g, '_')}` : 'sana_mart_wishlist_guest';

const ZoomableImage = ({ src, alt, className = "" }: { src: string; alt: string; className?: string }) => {
    const [scale, setScale] = useState(1);
    const [position, setPosition] = useState({ x: 0, y: 0 });
    const [isPanning, setIsPanning] = useState(false);

    const containerRef = useRef<HTMLDivElement>(null);
    const imgRef = useRef<HTMLImageElement>(null);

    // Coordinate refs for drag/pan
    const panStartRef = useRef({ x: 0, y: 0 });
    const positionRef = useRef({ x: 0, y: 0 });
    positionRef.current = position;

    const scaleRef = useRef(1);
    scaleRef.current = scale;

    const initialDistanceRef = useRef<number | null>(null);
    const lastTouchTimeRef = useRef(0);

    // Smooth clamping of panning boundaries based on zoom scale
    const clampPosition = useCallback((newX: number, newY: number, currentScale: number) => {
        if (!containerRef.current || !imgRef.current) return { x: 0, y: 0 };
        const containerRect = containerRef.current.getBoundingClientRect();
        
        // Max offset the image can pan so it doesn't leave the screen too much
        const maxDeltaX = Math.max(0, (containerRect.width * (currentScale - 1)) / 2);
        const maxDeltaY = Math.max(0, (containerRect.height * (currentScale - 1)) / 2);

        return {
            x: Math.max(-maxDeltaX, Math.min(newX, maxDeltaX)),
            y: Math.max(-maxDeltaY, Math.min(newY, maxDeltaY))
        };
    }, []);

    // Update with clamping
    const updatePosition = useCallback((newX: number, newY: number, currentScale: number) => {
        const clamped = clampPosition(newX, newY, currentScale);
        setPosition(clamped);
    }, [clampPosition]);

    // Track mouse dragging
    const handleMouseDown = (e: React.MouseEvent) => {
        if (scaleRef.current <= 1) return;
        e.preventDefault();
        setIsPanning(true);
        panStartRef.current = { x: e.clientX - positionRef.current.x, y: e.clientY - positionRef.current.y };
    };

    const handleMouseMove = (e: React.MouseEvent) => {
        if (!isPanning || scaleRef.current <= 1) return;
        e.preventDefault();
        const newX = e.clientX - panStartRef.current.x;
        const newY = e.clientY - panStartRef.current.y;
        updatePosition(newX, newY, scaleRef.current);
    };

    const handleMouseUpOrLeave = () => {
        setIsPanning(false);
    };

    // Double tab or double click toggle zoom
    const handleDoubleClick = (clientX: number, clientY: number) => {
        if (scaleRef.current > 1) {
            // Zoom out
            setScale(1);
            setPosition({ x: 0, y: 0 });
        } else {
            // Zoom in at target pointer or center
            const targetScale = 2.5;
            setScale(targetScale);
            
            // Pan towards the double-click point
            if (containerRef.current) {
                const rect = containerRef.current.getBoundingClientRect();
                const centerX = rect.left + rect.width / 2;
                const centerY = rect.top + rect.height / 2;
                const clickOffsetX = clientX - centerX;
                const clickOffsetY = clientY - centerY;
                
                // Translate the opposite direction to focus on clicked area
                const newX = -clickOffsetX * (targetScale - 1);
                const newY = -clickOffsetY * (targetScale - 1);
                updatePosition(newX, newY, targetScale);
            } else {
                setPosition({ x: 0, y: 0 });
            }
        }
    };

    // Native mouse and touch event registration
    useEffect(() => {
        const container = containerRef.current;
        if (!container) return;

        // Prevent window scroll on wheel interactions when zoomed
        const handleWheel = (e: WheelEvent) => {
            if (scaleRef.current === 1 && e.deltaY > 0) {
                // Let page scroll if we are fully zoomed out and scrolling down,
                // but if we are zooming, prevent default and adjust scale.
                return;
            }
            e.preventDefault();
            const zoomIntensity = 0.005;
            const newScale = Math.max(1, Math.min(scaleRef.current - e.deltaY * zoomIntensity, 4));
            setScale(newScale);

            if (newScale === 1) {
                setPosition({ x: 0, y: 0 });
            } else {
                updatePosition(positionRef.current.x, positionRef.current.y, newScale);
            }
        };

        // Touch input handling
        const handleTouchStart = (e: TouchEvent) => {
            const now = Date.now();
            const timeDiff = now - lastTouchTimeRef.current;
            lastTouchTimeRef.current = now;

            if (e.touches.length === 2) {
                // Pinch start
                const t1 = e.touches[0];
                const t2 = e.touches[1];
                const dist = Math.hypot(t1.clientX - t2.clientX, t1.clientY - t2.clientY);
                initialDistanceRef.current = dist;
            } else if (e.touches.length === 1) {
                // Potential double tap
                if (timeDiff < 300) {
                    e.preventDefault();
                    const touch = e.touches[0];
                    handleDoubleClick(touch.clientX, touch.clientY);
                } else if (scaleRef.current > 1) {
                    setIsPanning(true);
                    const touch = e.touches[0];
                    panStartRef.current = { 
                        x: touch.clientX - positionRef.current.x, 
                        y: touch.clientY - positionRef.current.y 
                    };
                }
            }
        };

        const handleTouchMove = (e: TouchEvent) => {
            if (e.touches.length === 2 && initialDistanceRef.current !== null) {
                // Pinch move
                e.preventDefault();
                const t1 = e.touches[0];
                const t2 = e.touches[1];
                const dist = Math.hypot(t1.clientX - t2.clientX, t1.clientY - t2.clientY);
                
                // Scale factor
                const ratio = dist / initialDistanceRef.current;
                const targetScale = Math.max(1, Math.min(scaleRef.current * ratio * 0.98, 4)); // smooth factor
                
                setScale(targetScale);
                initialDistanceRef.current = dist; // continuously sample

                if (targetScale === 1) {
                    setPosition({ x: 0, y: 0 });
                } else {
                    updatePosition(positionRef.current.x, positionRef.current.y, targetScale);
                }
            } else if (e.touches.length === 1 && scaleRef.current > 1) {
                // Single touch drag/pan
                e.preventDefault();
                const touch = e.touches[0];
                const newX = touch.clientX - panStartRef.current.x;
                const newY = touch.clientY - panStartRef.current.y;
                updatePosition(newX, newY, scaleRef.current);
            }
        };

        const handleTouchEnd = () => {
            initialDistanceRef.current = null;
            setIsPanning(false);
            if (scaleRef.current <= 1) {
                setPosition({ x: 0, y: 0 });
            } else {
                updatePosition(positionRef.current.x, positionRef.current.y, scaleRef.current);
            }
        };

        // Disable body scrolling
        const originalOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';

        container.addEventListener('wheel', handleWheel, { passive: false });
        container.addEventListener('touchstart', handleTouchStart, { passive: false });
        container.addEventListener('touchmove', handleTouchMove, { passive: false });
        container.addEventListener('touchend', handleTouchEnd);
        container.addEventListener('touchcancel', handleTouchEnd);

        return () => {
            document.body.style.overflow = originalOverflow;
            container.removeEventListener('wheel', handleWheel);
            container.removeEventListener('touchstart', handleTouchStart);
            container.removeEventListener('touchmove', handleTouchMove);
            container.removeEventListener('touchend', handleTouchEnd);
            container.removeEventListener('touchcancel', handleTouchEnd);
        };
    }, [updatePosition]);

    const handleZoomIn = () => {
        const nextScale = Math.min(scale + 0.5, 4);
        setScale(nextScale);
        if (nextScale === 1) setPosition({ x: 0, y: 0 });
    };

    const handleZoomOut = () => {
        const nextScale = Math.max(scale - 0.5, 1);
        setScale(nextScale);
        if (nextScale === 1) setPosition({ x: 0, y: 0 });
    };

    const handleReset = () => {
        setScale(1);
        setPosition({ x: 0, y: 0 });
    };

    const percentage = Math.round(scale * 100);

    return (
        <div 
            ref={containerRef}
            className="relative w-full h-full flex flex-col items-center justify-center overflow-hidden pointer-events-auto select-none"
            onMouseDown={handleMouseDown}
            onMouseMove={handleMouseMove}
            onMouseUp={handleMouseUpOrLeave}
            onMouseLeave={handleMouseUpOrLeave}
            onDoubleClick={(e) => handleDoubleClick(e.clientX, e.clientY)}
        >
            <div 
                className="relative transition-transform duration-100 ease-out flex items-center justify-center w-full h-full"
                style={{
                    transform: `translate3d(${position.x}px, ${position.y}px, 0px) scale(${scale})`,
                    cursor: scale > 1 ? (isPanning ? 'grabbing' : 'grab') : 'zoom-in',
                }}
            >
                <img
                    ref={imgRef}
                    src={(src && src.trim()) ? src.trim() : "https://images.unsplash.com/photo-1542272604-787c3835535d?auto=format&fit=crop&w=1000&q=80"}
                    alt={alt}
                    className={`max-w-full max-h-full object-contain pointer-events-none select-none transition-all duration-300 ${className}`}
                    referrerPolicy="no-referrer"
                    onError={(e) => {
                        const target = e.currentTarget;
                        if (!target.src.includes('photo-1542272604-787c3835535d')) {
                            target.src = "https://images.unsplash.com/photo-1542272604-787c3835535d?auto=format&fit=crop&w=1000&q=80";
                        }
                    }}
                />
            </div>

            {/* floating zoom control widget */}
            <div 
                className="absolute bottom-4 left-1/2 -translate-x-1/2 bg-black/60 backdrop-blur-md px-4 py-2 rounded-full text-white flex items-center gap-4 border border-white/10 shadow-xl transition-all duration-300 scale-95 hover:scale-100 z-50 pointer-events-auto"
                onClick={(e) => e.stopPropagation()}
            >
                <button
                    type="button"
                    onClick={handleZoomOut}
                    disabled={scale <= 1}
                    className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-white/15 disabled:opacity-40 transition-colors"
                >
                    <ZoomOut size={16} />
                </button>
                <span className="text-xs font-mono font-bold tracking-wider min-w-[3.5rem] text-center">
                    {percentage}%
                </span>
                <button
                    type="button"
                    onClick={handleZoomIn}
                    disabled={scale >= 4}
                    className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-white/15 disabled:opacity-40 transition-colors"
                >
                    <ZoomIn size={16} />
                </button>
                <div className="w-[1px] h-4 bg-white/20" />
                <button
                    type="button"
                    onClick={handleReset}
                    disabled={scale === 1 && position.x === 0 && position.y === 0}
                    className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-white/15 disabled:opacity-40 transition-colors"
                    title="Reset Zoom"
                >
                    <RotateCcw size={14} />
                </button>
            </div>
        </div>
    );
};

const alphabets = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
function HyperText({ text, duration = 800, className = "" }: { text: string; duration?: number; className?: string }) {
  const [displayText, setDisplayText] = useState(text.split(""));
  const iterations = useRef(0);
  useEffect(() => {
    iterations.current = 0;
    const interval = setInterval(() => {
      if (iterations.current < text.length) {
        setDisplayText(t => t.map((l, i) => l === " " ? l : i <= iterations.current ? text[i] ?? "" : alphabets[Math.floor(Math.random() * alphabets.length)]));
        iterations.current += 0.1;
      } else {
        clearInterval(interval);
      }
    }, duration / (text.length * 10));
    return () => clearInterval(interval);
  }, [text, duration]);
  return (
    <div className={`flex overflow-hidden font-mono ${className}`}>
      {displayText.map((letter, i) => <span key={i} className="min-w-[0.1em]">{letter}</span>)}
    </div>
  );
}

const Preloader = ({ logoUrl, logoReady }: { logoUrl: string; logoReady: boolean }) => {
    const [phase, setPhase] = useState<'media'|'mart'>('media');
    useEffect(() => {
        const timer = setTimeout(() => {
            setPhase('mart');
        }, 800);
        return () => clearTimeout(timer);
    }, []);

    return (
        <motion.div
            initial={{ opacity: 1 }}
            exit={{ opacity: 0, transition: { duration: 0.8, ease: [0.76, 0, 0.24, 1] } }}
            style={{ willChange: 'opacity' }}
            className="fixed inset-0 z-[100] bg-black flex flex-col items-center justify-center overflow-hidden"
        >
            <div className="relative flex flex-col items-center gap-12">
                <motion.div
                    initial={{ opacity: 0, scale: 0.8, y: 20 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    transition={{ duration: 1, ease: [0.16, 1, 0.3, 1] }}
                >
                    {logoReady ? <Logo customSrc={logoUrl} size="lg" variant="light" /> : <div style={{ height: '80px', width: 'auto' }} />}
                </motion.div>

                <AnimatePresence mode="wait">
                  <motion.div key={phase} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.4 }}>
                    <HyperText
                      text={phase === 'media' ? 'SANA MEDIA' : 'SANA MART'}
                      duration={600}
                      className="text-white text-xl md:text-2xl font-black tracking-[0.3em] uppercase justify-center"
                    />
                  </motion.div>
                </AnimatePresence>

                <div className="relative w-64 h-[1px] bg-white/10 overflow-hidden">
                    <motion.div
                        initial={{ x: "-100%" }}
                        animate={{ x: "100%" }}
                        transition={{ duration: 1.4, repeat: Infinity, ease: "linear" }}
                        className="absolute inset-0 bg-primary-accent w-1/2"
                    />
                </div>
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 0.5, duration: 1 }}
                    className="flex flex-col items-center gap-2"
                >
                    <span className="text-white/40 font-headline font-black uppercase tracking-[0.6em] text-[10px]">
                        Style Redefined
                    </span>
                </motion.div>
            </div>
        </motion.div>
    );
};

const OrangeDot = () => <span className="text-primary-accent">.</span>;

const ScrollReveal = ({ children, delay = 0 }: { children: React.ReactNode; delay?: number }) => (
    <motion.div
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: "-50px 0px" }}
        transition={{ duration: 0.7, delay, ease: [0.16, 1, 0.3, 1] }}
        style={{ willChange: 'opacity, transform' }}
    >
        {children}
    </motion.div>
);



const LoginModal = ({ isOpen, onClose, onLocalAuth }: { isOpen: boolean; onClose: () => void; onLocalAuth: () => void }) => {
    const [password, setPassword] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const STAFF_EMAIL = 'staff@sanamart.com';

    const handleLogin = async (e: React.FormEvent) => {
        e.preventDefault();
        
        // Check for admin password from environment
        const adminPass = import.meta.env.VITE_ADMIN_PASSWORD || 'sana2026';
        if (password === adminPass) {
            onLocalAuth();
            onClose();
            return;
        }

        setLoading(true);
        setError(null);
        try {
            const { error } = await supabase.auth.signInWithPassword({ email: STAFF_EMAIL, password });
            if (error) throw error;
            onClose();
        } catch (err: any) {
            setError(err.message || 'Login failed');
        } finally {
            setLoading(false);
        }
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={onClose}
                className="absolute inset-0 bg-black/60 backdrop-blur-md"
            />
            <motion.div
                initial={{ opacity: 0, scale: 0.95, y: 20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                className="relative w-full max-w-md bg-white rounded-3xl p-10 shadow-2xl overflow-hidden"
            >
                <div className="flex justify-between items-center mb-10">
                    <h3 className="text-3xl font-headline font-black uppercase tracking-tighter">Staff Entrance<OrangeDot /></h3>
                    <button onClick={onClose} className="p-2 hover:bg-black/5 rounded-full transition-colors">
                        <X size={24} />
                    </button>
                </div>

                <form onSubmit={handleLogin} className="space-y-6">
                    <div>
                        <label className="block text-[10px] font-black uppercase tracking-widest text-muted-foreground mb-2">Admin Password</label>
                        <input
                            type="password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            required
                            className="w-full bg-surface px-6 py-4 rounded-2xl border border-black/5 focus:border-primary-accent outline-none font-bold placeholder:text-black/20"
                            placeholder="••••••••"
                        />
                    </div>

                    {error && (
                        <div className="p-4 bg-primary-accent/10 rounded-xl text-primary-accent text-[10px] font-bold uppercase tracking-widest">
                            {error}
                        </div>
                    )}

                    <button
                        type="submit"
                        disabled={loading}
                        className="w-full bg-black text-white py-5 rounded-2xl font-black uppercase tracking-widest hover:bg-primary-accent transition-all active:scale-[0.98] disabled:opacity-50"
                    >
                        {loading ? 'Authenticating...' : 'Sign In'}
                    </button>
                    
                    <p className="text-[9px] text-center text-muted-foreground uppercase font-bold tracking-widest">
                        Authorized Staff Only
                    </p>
                </form>
            </motion.div>
        </div>
    );
};

const ShopperNameModal = ({ isOpen, onSave }: { isOpen: boolean; onSave: (name: string) => void }) => {
    const [name, setName] = useState('');
    const [error, setError] = useState(false);

    if (!isOpen) return null;

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!name.trim()) {
            setError(true);
            return;
        }
        onSave(name.trim());
    };

    return (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-black/60 backdrop-blur-md">
            <motion.div
                initial={{ opacity: 0, scale: 0.95, y: 20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                className="relative w-full max-w-sm bg-white rounded-[2.5rem] p-10 shadow-2xl text-center"
            >
                <div className="w-16 h-16 bg-primary-accent/10 rounded-full flex items-center justify-center mx-auto mb-6">
                    <ShoppingBag className="text-primary-accent" size={24} />
                </div>
                <h3 className="text-2xl font-headline font-black uppercase tracking-tighter mb-2">Welcome to Sana<OrangeDot /></h3>
                <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground mb-8">Please enter your name to start shopping</p>
                
                <form onSubmit={handleSubmit} className="space-y-4">
                    <input
                        type="text"
                        autoFocus
                        value={name}
                        onChange={(e) => { setName(e.target.value); setError(false); }}
                        className={`w-full bg-surface-low border rounded-2xl px-6 py-4 outline-none font-bold text-center transition-all ${error ? 'border-red-500 ring-4 ring-red-500/10' : 'border-black/5 focus:border-primary-accent'}`}
                        placeholder="Your Name"
                    />
                    <button
                        type="submit"
                        className="w-full bg-black text-white py-5 rounded-2xl font-black uppercase tracking-widest hover:bg-primary-accent transition-all active:scale-95 shadow-xl"
                    >
                        Confirm & Enter
                    </button>
                </form>
            </motion.div>
        </div>
    );
};

const CategoryPill = ({ label, active, onClick }: { label: string; active?: boolean; onClick?: () => void }) => (
    <motion.button
        whileTap={{ scale: 0.96 }}
        onClick={onClick}
        className={`px-6 py-2.5 rounded-full text-xs font-headline font-bold uppercase tracking-wider transition-all border ${
            active
                ? 'bg-black text-white border-black shadow-xs'
                : 'bg-white text-black border border-black/15 hover:border-black'
        }`}
    >
        {label}
    </motion.button>
);

const compressImageToBase64 = (file: File, maxWidth = 1200, quality = 0.85): Promise<string> => {
    return new Promise((resolve) => {
        const reader = new FileReader();
        reader.onload = () => {
            const raw = reader.result as string;
            const img = new Image();
            img.onload = () => {
                if (img.width <= maxWidth && file.size < 400 * 1024) {
                    resolve(raw);
                    return;
                }
                const scale = Math.min(1, maxWidth / img.width);
                const canvas = document.createElement('canvas');
                canvas.width = Math.round(img.width * scale);
                canvas.height = Math.round(img.height * scale);
                const ctx = canvas.getContext('2d');
                if (!ctx) {
                    resolve(raw);
                    return;
                }
                ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
                resolve(canvas.toDataURL('image/jpeg', quality));
            };
            img.onerror = () => resolve(raw);
            img.src = raw;
        };
        reader.onerror = () => resolve(URL.createObjectURL(file));
        reader.readAsDataURL(file);
    });
};

interface ProductProps {
    id: string;
    title: string;
    category: string;
    image: string;
    description?: string;
    price?: number | string;
    delay?: number;
    className?: string;
    imageContainerClassName?: string;
    badge?: string;
    badgeVariant?: 'primary' | 'sale' | 'new';
    colours?: string[];
    sizes?: string[];
    is_active?: boolean;
    sort_order?: number;
    isPromo?: boolean;
    expiryDate?: string;
    wasPrice?: string | number;
    isQuoteBased?: boolean;
    seasonalKey?: string;
}

type CartItem = {
    id: string;
    cartId: string; // Unique ID for each item in cart (to allow multiple same products with different options)
    title: string;
    colour: string;
    size: string;
    image: string;
};

const WHATSAPP_STORE_NUMBER = '260762743458';

const buildPromoWhatsAppUrl = (
    product: { title: string; category?: string; price?: number | string; id?: string },
    selectedOption?: { colour?: string; size?: string; quantity?: number }
) => {
    const priceDisplay = product.price 
        ? (typeof product.price === 'number' ? `K${product.price}` : String(product.price))
        : (product.id?.includes('tee') ? 'K250' : product.id?.includes('cap') ? 'K180' : 'K120');
    
    const quantity = selectedOption?.quantity || 1;
    const parts: string[] = [];
    if (selectedOption?.size && selectedOption?.colour && selectedOption.size !== 'Standard' && selectedOption.colour !== 'Standard') {
        parts.push(`${selectedOption.size} / ${selectedOption.colour}`);
    } else if (selectedOption?.size && selectedOption.size !== 'Standard') {
        parts.push(selectedOption.size);
    } else if (selectedOption?.colour && selectedOption.colour !== 'Standard') {
        parts.push(selectedOption.colour);
    }
    const sizeColourLine = parts.length > 0 ? `\nSize/Colour: ${parts.join(', ')}` : '';
    const pageUrl = typeof window !== 'undefined' ? window.location.href : 'https://sanamedia.com/mart';

    const message = 
`Hello Sana Mart, I'd like to order:
Product: ${product.title}
Category: ${product.category || 'Special Drop'}
Price: ${priceDisplay}
Quantity: ${quantity}${sizeColourLine}
Product link: ${pageUrl}`;

    return `https://wa.me/${WHATSAPP_STORE_NUMBER}?text=${encodeURIComponent(message)}`;
};

const ProductCard = ({ 
    id, 
    title, 
    category, 
    image, 
    description,
    price,
    wasPrice,
    isQuoteBased = false,
    seasonalKey,
    delay = 0, 
    badge, 
    badgeVariant = 'primary', 
    colours = [], 
    sizes = [],
    isPromo = false,
    expiryDate,
    isWishlisted,
    toggleWishlist,
    onAddToCart,
    onOpenPromoOptions,
    onRequestQuote,
    darkMode = false,
    onClickImage,
    className = '',
    imageContainerClassName
}: ProductProps & { 
    isWishlisted: boolean; 
    toggleWishlist: (id: string) => void;
    onAddToCart: (item: Omit<CartItem, 'cartId'>) => void;
    onOpenPromoOptions?: (product: ProductProps) => void;
    onRequestQuote?: (product: ProductProps) => void;
    darkMode?: boolean;
    onClickImage?: (imageSrc: string, title?: string) => void;
    className?: string;
    imageContainerClassName?: string;
}) => {
    const [imgLoading, setImgLoading] = useState(true);
    const [imgError, setImgError] = useState(false);
    const [lightboxOpen, setLightboxOpen] = useState(false);

    useEffect(() => {
        if (!lightboxOpen) return;
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') {
                setLightboxOpen(false);
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [lightboxOpen]);

    const isPromoItem = isPromo || id.startsWith('p-indep-') || category === 'Independence';

    const handleAddToCart = () => {
        if (isPromoItem) {
            if (onOpenPromoOptions) {
                onOpenPromoOptions({
                    id,
                    title,
                    category,
                    image,
                    description,
                    price,
                    colours,
                    sizes,
                    isPromo: true
                });
            } else {
                const url = buildPromoWhatsAppUrl({ id, title, category, price }, {
                    colour: colours[0] || 'Standard',
                    size: sizes[0] || 'Standard',
                    quantity: 1
                });
                window.open(url, '_blank');
            }
            return;
        }

        onAddToCart({
            id,
            title,
            colour: colours[0] || 'Standard',
            size: sizes[0] || 'Standard',
            image
        });
    };

    const displayBadge = badge || (badgeVariant === 'new' ? 'New' : badgeVariant === 'sale' ? 'Sale' : '');
    const priceText = price 
        ? (typeof price === 'number' ? `K${price}` : (String(price).startsWith('K') || String(price).startsWith('ZMW') ? String(price) : `K${price}`))
        : (id.includes('tee') ? 'K250' : id.includes('cap') ? 'K180' : id.includes('mug') ? 'K120' : null);

    return (
        <>
            <motion.div
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, delay, ease: [0.16, 1, 0.3, 1] }}
                className={`group flex flex-col h-full bg-white rounded-xl sm:rounded-2xl p-2.5 sm:p-4 border border-black/5 shadow-sm hover:shadow-md transition-all duration-300 ${className}`}
            >
                {/* Image Top: aspect-square or custom height on mobile/md, object-fit cover, rounded-xl */}
                <div 
                    onClick={() => {
                        if (onClickImage) onClickImage(image, title);
                        else setLightboxOpen(true);
                    }}
                    className={`relative overflow-hidden rounded-xl bg-[#f7f7f8] mb-2 sm:mb-3.5 cursor-zoom-in ${
                        imageContainerClassName || 'aspect-square'
                    }`}
                >
                    {imgLoading && !imgError && (
                        <div className="absolute inset-0 bg-neutral-200 animate-pulse z-10" />
                    )}

                    {imgError ? (
                        <div className="absolute inset-0 flex items-center justify-center bg-neutral-100">
                            <span className="text-3xl font-headline font-black text-primary-accent/30 uppercase">
                                {category.charAt(0)}
                            </span>
                        </div>
                    ) : (
                        <img
                            src={(image && image.trim()) ? image.trim() : '/logo.png'}
                            alt={title}
                            loading="lazy"
                            className={`h-full w-full object-cover transition-transform duration-500 group-hover:scale-105 ${imgLoading ? 'opacity-0' : 'opacity-100'}`}
                            onLoad={() => setImgLoading(false)}
                            onError={() => {
                                setImgLoading(false);
                                setImgError(true);
                            }}
                            referrerPolicy="no-referrer"
                        />
                    )}
                    
                    {/* NEW/SALE/HOT badge pill overlaid top-left on image (black background white text) */}
                    {displayBadge && (
                        <div className="absolute top-2 left-2 sm:top-2.5 sm:left-2.5 z-20">
                            <span className="bg-black text-white text-[8px] sm:text-[9px] font-headline font-black px-2 sm:px-2.5 py-0.5 sm:py-1 rounded-full uppercase tracking-wider shadow-sm">
                                {displayBadge}
                            </span>
                        </div>
                    )}

                    {/* Wishlist heart top-right on image */}
                    <div className="absolute top-2 right-2 sm:top-2.5 sm:right-2.5 z-20" onClick={(e) => e.stopPropagation()}>
                        <button 
                            onClick={(e) => {
                                e.stopPropagation();
                                toggleWishlist(id);
                            }}
                            className={`w-7 h-7 sm:w-9 sm:h-9 rounded-full ${isWishlisted ? 'bg-black text-white' : 'bg-white/90 text-black hover:bg-white'} backdrop-blur-md flex items-center justify-center border border-black/5 hover:scale-105 transition-all shadow-sm cursor-pointer`}
                            title={isWishlisted ? "Remove from wishlist" : "Add to wishlist"}
                        >
                            <Heart size={13} className="sm:w-[15px] sm:h-[15px]" fill={isWishlisted ? "currentColor" : "none"} />
                        </button>
                    </div>
                </div>

                {/* Below: title in Plus Jakarta Sans semibold (max 2 lines, text-overflow ellipsis), category, optional description & price */}
                <div className="flex flex-col flex-grow justify-between">
                    <div>
                        <h3 className="font-headline font-semibold text-xs sm:text-base text-black group-hover:text-primary-accent transition-colors line-clamp-2 mb-1 leading-snug">
                            {title}
                        </h3>
                        {description && (
                            <p className="text-[11px] text-neutral-500 font-sans line-clamp-2 mb-2 leading-relaxed">
                                {description}
                            </p>
                        )}
                        <div className="flex items-center justify-between mb-2 sm:mb-3">
                            <span className="text-[9px] sm:text-[10px] font-headline font-bold uppercase tracking-wider text-primary-accent block">
                                {category}
                            </span>
                            {isQuoteBased ? (
                                <span className="text-[10px] font-headline font-bold uppercase tracking-wider text-neutral-500 bg-neutral-100 px-2 py-0.5 rounded">
                                    Quote on Spec
                                </span>
                            ) : priceText ? (
                                <div className="flex flex-col items-end leading-none">
                                    {wasPrice && (
                                        <span className="text-[10px] line-through text-neutral-400 mb-0.5">
                                            {typeof wasPrice === 'number' ? `K${wasPrice}` : String(wasPrice)}
                                        </span>
                                    )}
                                    <span className={`text-xs sm:text-sm font-headline font-bold ${wasPrice ? 'text-[#b91c1c]' : 'text-black'}`}>
                                        {priceText}
                                    </span>
                                </div>
                            ) : null}
                        </div>
                    </div>

                    {/* Action button bottom: "Request Quote" for quote-based or "Add to Cart" */}
                    {isQuoteBased ? (
                        <button
                            onClick={(e) => {
                                e.stopPropagation();
                                if (onRequestQuote) {
                                    onRequestQuote({
                                        id,
                                        title,
                                        category,
                                        image,
                                        description,
                                        price,
                                        wasPrice,
                                        isQuoteBased: true,
                                        colours,
                                        sizes
                                    });
                                }
                            }}
                            className="w-full py-2 sm:py-2.5 rounded-lg sm:rounded-xl font-headline font-bold text-[10px] sm:text-xs uppercase tracking-wider transition-colors cursor-pointer flex items-center justify-center gap-1.5 bg-[#FF5C2F] hover:bg-[#e04f26] text-white shadow-xs active:scale-95"
                        >
                            <MessageCircle size={13} />
                            <span>Request Quote</span>
                        </button>
                    ) : (
                        <button
                            onClick={(e) => {
                                e.stopPropagation();
                                handleAddToCart();
                            }}
                            className={`w-full py-2 sm:py-2.5 rounded-lg sm:rounded-xl font-headline font-bold text-[10px] sm:text-xs uppercase tracking-wider transition-colors cursor-pointer flex items-center justify-center gap-1.5 ${
                                isPromoItem
                                    ? 'bg-black hover:bg-[#198A00] text-white border border-black shadow-xs'
                                    : 'bg-white hover:bg-black hover:text-white text-black border border-black/15'
                            }`}
                        >
                            {isPromoItem && <MessageCircle size={13} />}
                            <span>Add to Cart</span>
                        </button>
                    )}
                </div>
            </motion.div>

            <AnimatePresence>
                {lightboxOpen && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.3 }}
                        className="fixed inset-0 bg-black/90 backdrop-blur-xl z-[10000] flex items-center justify-center cursor-zoom-out"
                        onClick={() => setLightboxOpen(false)}
                    >
                        <button
                            type="button"
                            onClick={(e) => {
                                e.stopPropagation();
                                setLightboxOpen(false);
                            }}
                            className="absolute top-4 right-4 sm:top-6 sm:right-6 w-12 h-12 rounded-full bg-black/60 hover:bg-black/80 text-white flex items-center justify-center transition-all border border-white/20 z-[600] shadow-2xl scale-100 active:scale-95 cursor-pointer"
                            title="Close"
                        >
                            <X size={24} strokeWidth={2.5} />
                        </button>

                        <motion.div
                            initial={{ scale: 0.85, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            exit={{ scale: 0.85, opacity: 0 }}
                            transition={{ type: "spring", damping: 25, stiffness: 200 }}
                            className="w-[95vw] h-[85vh] max-w-4xl relative flex items-center justify-center pointer-events-auto"
                            onClick={(e) => e.stopPropagation()}
                        >
                            <ZoomableImage
                                src={(image && image.trim()) ? image.trim() : '/logo.png'}
                                alt={title}
                                className="rounded-[2rem]"
                            />
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>
        </>
    );
};

/* ── Promo Product Option Modal (WhatsApp Concierge Order) ─────── */
const PromoProductOptionModal = ({
    isOpen,
    onClose,
    product
}: {
    isOpen: boolean;
    onClose: () => void;
    product: ProductProps | null;
}) => {
    if (!product) return null;

    const [selectedColour, setSelectedColour] = useState<string>(() => product.colours?.[0] || 'Standard');
    const [selectedSize, setSelectedSize] = useState<string>(() => product.sizes?.[0] || 'Standard');
    const [quantity, setQuantity] = useState<number>(1);

    useEffect(() => {
        if (product) {
            setSelectedColour(product.colours?.[0] || 'Standard');
            setSelectedSize(product.sizes?.[0] || 'Standard');
            setQuantity(1);
        }
    }, [product]);

    const handleConfirmOrder = () => {
        const url = buildPromoWhatsAppUrl(product, {
            colour: selectedColour,
            size: selectedSize,
            quantity
        });
        window.open(url, '_blank');
        onClose();
    };

    const priceDisplay = product.price 
        ? (typeof product.price === 'number' ? `K${product.price}` : String(product.price))
        : (product.id?.includes('tee') ? 'K250' : product.id?.includes('cap') ? 'K180' : 'K120');

    return (
        <AnimatePresence>
            {isOpen && (
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="fixed inset-0 bg-black/75 backdrop-blur-md z-[10001] flex items-end sm:items-center justify-center p-0 sm:p-4"
                    onClick={onClose}
                >
                    <motion.div
                        initial={{ y: '100%', opacity: 0 }}
                        animate={{ y: 0, opacity: 1 }}
                        exit={{ y: '100%', opacity: 0 }}
                        transition={{ type: 'spring', damping: 25, stiffness: 300 }}
                        onClick={(e) => e.stopPropagation()}
                        className="w-full sm:max-w-md bg-white rounded-t-[2.5rem] sm:rounded-[2.5rem] p-6 sm:p-8 shadow-2xl relative overflow-hidden border border-black/5"
                    >
                        {/* Header */}
                        <div className="flex items-start justify-between pb-4 border-b border-black/5">
                            <div className="flex items-center gap-3">
                                <div className="w-14 h-14 rounded-2xl overflow-hidden bg-neutral-100 border border-black/5 shrink-0">
                                    <img src={(product.image && product.image.trim()) ? product.image.trim() : '/logo.png'} alt={product.title} className="w-full h-full object-cover" />
                                </div>
                                <div>
                                    <span className="text-[9px] font-black uppercase tracking-wider text-[#198A00] bg-emerald-50 px-2 py-0.5 rounded-full inline-block mb-1">
                                        Independence Drop · Holiday Item
                                    </span>
                                    <h4 className="font-headline font-black text-sm uppercase text-black line-clamp-1">{product.title}</h4>
                                    <p className="text-xs font-bold text-black font-headline">{priceDisplay}</p>
                                </div>
                            </div>
                            <button
                                onClick={onClose}
                                className="w-8 h-8 rounded-full bg-neutral-100 flex items-center justify-center text-black hover:bg-black hover:text-white transition-colors cursor-pointer"
                            >
                                <X size={15} />
                            </button>
                        </div>

                        {/* Options */}
                        <div className="py-5 space-y-4">
                            {/* Colours */}
                            {product.colours && product.colours.length > 0 && product.colours[0] !== 'Standard' && (
                                <div className="space-y-1.5">
                                    <label className="text-[10px] font-black uppercase tracking-widest text-neutral-500">
                                        Select Colour: <span className="text-black font-bold">{selectedColour}</span>
                                    </label>
                                    <div className="flex flex-wrap gap-2">
                                        {product.colours.map(c => (
                                            <button
                                                key={c}
                                                type="button"
                                                onClick={() => setSelectedColour(c)}
                                                className={`px-3.5 py-2 rounded-xl text-xs font-bold uppercase tracking-wider border transition-all cursor-pointer ${
                                                    selectedColour === c 
                                                        ? 'bg-black text-white border-black shadow-xs' 
                                                        : 'bg-white text-neutral-700 border-neutral-200 hover:border-black'
                                                }`}
                                            >
                                                {c}
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {/* Sizes */}
                            {product.sizes && product.sizes.length > 0 && product.sizes[0] !== 'Standard' && (
                                <div className="space-y-1.5">
                                    <label className="text-[10px] font-black uppercase tracking-widest text-neutral-500">
                                        Select Size: <span className="text-black font-bold">{selectedSize}</span>
                                    </label>
                                    <div className="flex flex-wrap gap-2">
                                        {product.sizes.map(s => (
                                            <button
                                                key={s}
                                                type="button"
                                                onClick={() => setSelectedSize(s)}
                                                className={`px-3.5 py-2 rounded-xl text-xs font-bold uppercase tracking-wider border transition-all cursor-pointer ${
                                                    selectedSize === s 
                                                        ? 'bg-[#198A00] text-white border-[#198A00] shadow-xs' 
                                                        : 'bg-white text-neutral-700 border-neutral-200 hover:border-black'
                                                }`}
                                            >
                                                {s}
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {/* Quantity */}
                            <div className="space-y-1.5">
                                <label className="text-[10px] font-black uppercase tracking-widest text-neutral-500">Quantity</label>
                                <div className="flex items-center gap-3">
                                    <button
                                        type="button"
                                        onClick={() => setQuantity(Math.max(1, quantity - 1))}
                                        className="w-10 h-10 rounded-xl border border-black/15 flex items-center justify-center font-black text-base hover:bg-neutral-100 transition-colors cursor-pointer"
                                    >
                                        -
                                    </button>
                                    <span className="font-headline font-black text-base w-8 text-center">{quantity}</span>
                                    <button
                                        type="button"
                                        onClick={() => setQuantity(quantity + 1)}
                                        className="w-10 h-10 rounded-xl border border-black/15 flex items-center justify-center font-black text-base hover:bg-neutral-100 transition-colors cursor-pointer"
                                    >
                                        +
                                    </button>
                                </div>
                            </div>
                        </div>

                        {/* CTA */}
                        <div className="pt-2">
                            <button
                                type="button"
                                onClick={handleConfirmOrder}
                                className="w-full py-4 rounded-2xl bg-[#198A00] hover:bg-[#146b00] text-white font-headline font-black text-xs uppercase tracking-widest flex items-center justify-center gap-2 transition-all shadow-md active:scale-95 cursor-pointer"
                            >
                                <MessageCircle size={16} />
                                <span>Order on WhatsApp</span>
                            </button>
                            <p className="text-[10px] text-neutral-400 text-center mt-2.5">
                                Direct holiday priority order via Sana Mart WhatsApp concierge.
                            </p>
                        </div>
                    </motion.div>
                </motion.div>
            )}
        </AnimatePresence>
    );
};
const BestSellerCard = ({
    product,
    isWishlisted,
    toggleWishlist,
    onAddToCart,
    onWhatsAppOrder,
    onClickImage
}: {
    product: ProductProps;
    isWishlisted: boolean;
    toggleWishlist: (id: string) => void;
    onAddToCart: (item: Omit<CartItem, 'cartId'>) => void;
    onWhatsAppOrder: (product: ProductProps, colour?: string, size?: string) => void;
    onClickImage?: (src: string, title?: string) => void;
}) => {
    const firstColour = product.colours?.[0] || 'Standard';
    const firstSize = product.sizes?.[0] || 'Standard';

    return (
        <div className="bg-white rounded-xl md:rounded-2xl border border-black/5 shadow-sm overflow-hidden flex flex-row group hover:shadow-md transition-shadow min-h-[100px] md:min-h-[220px]">
            {/* Left: product image. Mobile: 100px wide, 100px tall, object-fit cover, rounded-l-xl, flex-shrink 0 */}
            <div 
                className="relative w-[100px] h-[100px] md:w-[200px] md:h-auto md:min-h-[220px] bg-[#f7f7f8] overflow-hidden shrink-0 cursor-zoom-in rounded-l-xl md:rounded-l-2xl"
                onClick={() => onClickImage?.(product.image, product.title)}
            >
                <img 
                    src={(product.image && product.image.trim()) ? product.image.trim() : '/logo.png'} 
                    alt={product.title} 
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" 
                    loading="lazy" 
                    referrerPolicy="no-referrer"
                />
                <button
                    onClick={(e) => {
                        e.stopPropagation();
                        toggleWishlist(product.id);
                    }}
                    className={`absolute top-1.5 right-1.5 md:top-3 md:right-3 w-6 h-6 md:w-8 md:h-8 rounded-full ${isWishlisted ? 'bg-black text-white' : 'bg-white/90 text-black'} flex items-center justify-center shadow-xs hover:scale-110 transition-transform cursor-pointer`}
                    title={isWishlisted ? "Remove from wishlist" : "Add to wishlist"}
                >
                    <Heart size={12} className="md:w-3.5 md:h-3.5" fill={isWishlisted ? "currentColor" : "none"} />
                </button>
            </div>

            {/* Right: mobile padding 12px (p-3), title 14px, category 10px, WhatsApp button small 10px padding */}
            <div className="p-3 md:p-6 flex flex-col justify-between flex-1 min-w-0">
                <div>
                    <span className="hidden md:inline-block bg-primary-accent text-white text-[9px] font-headline font-bold px-2.5 py-1 rounded-full uppercase tracking-wider w-fit mb-2">
                        BESTSELLER
                    </span>
                    <span className="text-[10px] font-headline font-bold uppercase tracking-wider text-primary-accent block mb-0.5 md:mb-1 leading-none">
                        {product.category}
                    </span>
                    <h3 className="font-headline font-bold text-[14px] md:text-xl text-black line-clamp-1 mb-0.5 md:mb-1 group-hover:text-primary-accent transition-colors leading-tight">
                        {product.title}
                    </h3>
                    <p className="hidden md:block text-xs text-neutral-500 font-sans line-clamp-1 mb-3">
                        Authentic drop. Hand-selected for Lusaka.
                    </p>

                    <div className="hidden md:block space-y-1 text-xs text-neutral-600 font-sans">
                        {product.colours && product.colours.length > 0 && (
                            <p>Colour: <span className="font-semibold text-black">{firstColour}</span></p>
                        )}
                        {product.sizes && product.sizes.length > 0 && (
                            <p>Size: <span className="font-semibold text-black">{firstSize}</span></p>
                        )}
                    </div>
                </div>

                {/* WhatsApp button: small 10px padding on mobile */}
                <button
                    onClick={() => onWhatsAppOrder(product, firstColour, firstSize)}
                    className="w-full mt-1.5 md:mt-2 bg-black hover:bg-primary-accent text-white py-[10px] md:py-3 px-2 md:px-4 rounded-lg md:rounded-xl font-headline font-bold text-[10px] md:text-xs uppercase tracking-wider flex items-center justify-center gap-1.5 md:gap-2 transition-colors cursor-pointer"
                >
                    <MessageCircle size={13} className="md:w-[15px] md:h-[15px]" />
                    <span>Order via WhatsApp</span>
                </button>
            </div>
        </div>
    );
};

const BackToMediaButton = ({ logoUrl, mediaLogoReady }: { logoUrl: string; mediaLogoReady: boolean }) => {
    const navigate = useNavigate();
    const [isVisible, setIsVisible] = useState(false);

    useEffect(() => {
        const timer = setTimeout(() => setIsVisible(true), 2000);
        return () => clearTimeout(timer);
    }, []);

    return (
        <AnimatePresence>
            {isVisible && (
                    <motion.button
                    initial={{ x: -100, opacity: 0 }}
                    animate={{ x: 0, opacity: 1 }}
                    exit={{ x: -100, opacity: 0 }}
                    transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
                    onClick={() => navigate('/')}
                    className="fixed bottom-8 left-6 z-[100] bg-white/90 backdrop-blur-md border border-black/10 shadow-lg rounded-2xl px-4 py-3 flex items-center gap-3 active:scale-95 transition-all hover:shadow-xl"
                >
                    <ArrowLeft size={12} className="text-[#FF1493]" />
          <div className="flex items-center gap-2">
            {mediaLogoReady ? <Logo customSrc={logoUrl} size="sm" mode="media" className="scale-75 origin-left" /> : <div style={{ height: '32px', width: 'auto' }} />}
            <span className="text-[11px] font-black uppercase tracking-widest text-black">Sana Media<span className="text-[#FF1493]">.</span></span>
          </div>
                </motion.button>
            )}
        </AnimatePresence>
    );
};

const CartDrawer = ({ 
    isOpen, 
    onClose, 
    cart, 
    removeFromCart, 
    shopperName, 
    toggleWishlist,
    wishlist,
    onClickImage
}: { 
    isOpen: boolean; 
    onClose: () => void; 
    cart: CartItem[]; 
    removeFromCart: (id: string) => void;
    shopperName: string;
    toggleWishlist: (id: string) => void;
    wishlist: string[];
    onClickImage?: (imageSrc: string, title?: string) => void;
}) => {
    const handleWhatsApp = () => {
        const message = `Hi! I'm ${shopperName}. I'd like to place an order from Sana Mart:\n\n` +
            cart.map((item, i) => `${i + 1}. ${item.title} — Colour: ${item.colour}, Size: ${item.size}`).join('\n') +
            `\n\nPlease confirm availability. Thank you!`;
        
        window.open(`https://wa.me/260762743458?text=${encodeURIComponent(message)}`, '_blank');
    };

    return (
        <AnimatePresence>
            {isOpen && (
                <motion.div 
                    key="cart-backdrop"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    onClick={onClose}
                    className="fixed inset-0 bg-black/40 backdrop-blur-sm z-[100]"
                />
            )}
            {isOpen && (
                <motion.div
                    key="cart-drawer"
                    initial={{ x: '100%' }}
                    animate={{ x: 0 }}
                    exit={{ x: '100%' }}
                    transition={{ type: 'spring', damping: 25, stiffness: 200 }}
                    className="fixed top-0 right-0 h-full w-full sm:max-w-md bg-white z-[101] shadow-2xl flex flex-col"
                >
                        {/* Header */}
                        <div className="p-8 border-b border-black/5 flex justify-between items-center bg-surface-low">
                            <div>
                                <h3 className="text-2xl font-black uppercase tracking-tighter">Your Bag<OrangeDot /></h3>
                                <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">{cart.length} Items</p>
                            </div>
                            <button onClick={onClose} className="w-10 h-10 rounded-full bg-white flex items-center justify-center hover:bg-black hover:text-white transition-all shadow-sm">
                                <X size={20} />
                            </button>
                        </div>

                        {/* Items */}
                        <div className="flex-1 overflow-y-auto p-8 space-y-6">
                            {cart.length === 0 ? (
                                <div className="h-full flex flex-col items-center justify-center text-center space-y-4">
                                    <ShoppingBag size={48} className="text-black/5" />
                                    <p className="font-black uppercase text-[10px] tracking-widest text-muted-foreground">Your bag is empty</p>
                                    <button onClick={onClose} className="text-primary-accent font-black uppercase text-[10px] tracking-widest hover:underline">Start Shopping</button>
                                </div>
                            ) : (
                                cart.map((item) => (
                                    <div key={item.cartId} className="flex gap-4 group">
                                        <div 
                                            className="w-24 h-28 rounded-2xl overflow-hidden bg-surface-low border border-black/5 shrink-0 cursor-zoom-in"
                                            onClick={() => onClickImage?.((item.image && item.image.trim()) ? item.image.trim() : '/logo.png', item.title)}
                                        >
                                            <img src={(item.image && item.image.trim()) ? item.image.trim() : '/logo.png'} className="w-full h-full object-cover" />
                                        </div>
                                        <div className="flex-1">
                                            <h4 className="font-bold uppercase text-sm leading-tight mb-1">{item.title}</h4>
                                            <p className="text-[9px] font-black uppercase tracking-widest text-muted-foreground mb-4">
                                                {item.colour} • {item.size}
                                            </p>
                                            <div className="flex items-center gap-3">
                                                <button 
                                                    onClick={() => toggleWishlist(item.id)}
                                                    className={`w-8 h-8 rounded-full border border-black/5 flex items-center justify-center transition-all ${wishlist.includes(item.id) ? 'bg-black text-white border-black' : 'hover:bg-black/5 text-black'}`}
                                                >
                                                    <Heart size={14} fill={wishlist.includes(item.id) ? "currentColor" : "none"} />
                                                </button>
                                                <button 
                                                    onClick={() => removeFromCart(item.cartId)}
                                                    className="text-[9px] font-black uppercase tracking-widest text-black/40 hover:text-red-500 transition-colors"
                                                >
                                                    Remove
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                ))
                            )}
                        </div>

                        {/* Footer */}
                        {cart.length > 0 && (
                            <div className="p-8 border-t border-black/5 bg-surface-low space-y-6">
                                <div className="space-y-4">
                                    <label className="block text-[10px] font-black uppercase tracking-widest text-muted-foreground">
                                        Ordering as {shopperName}
                                    </label>
                                </div>
                                <button 
                                    onClick={handleWhatsApp}
                                    className="w-full bg-black text-white py-5 rounded-2xl font-black uppercase text-xs tracking-widest flex items-center justify-center gap-3 hover:bg-primary-accent transition-all shadow-xl"
                                >
                                    Order via WhatsApp <ArrowRight size={16} />
                                </button>
                            </div>
                        )}
                    </motion.div>
            )}
        </AnimatePresence>
    );
};

const WishlistDrawer = ({ 
    isOpen, 
    onClose, 
    wishlist, 
    products, 
    toggleWishlist,
    onAddToCart,
    onClickImage
}: { 
    isOpen: boolean; 
    onClose: () => void; 
    wishlist: string[]; 
    products: ProductProps[];
    toggleWishlist: (id: string) => void;
    onAddToCart: (item: any) => void;
    onClickImage?: (imageSrc: string, title?: string) => void;
}) => {
    const wishlistedItems = products.filter(p => wishlist.includes(p.id));

    return (
        <AnimatePresence>
            {isOpen && (
                <motion.div 
                    key="wishlist-backdrop"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    onClick={onClose}
                    className="fixed inset-0 bg-black/40 backdrop-blur-sm z-[100]"
                />
            )}
            {isOpen && (
                <motion.div
                    key="wishlist-drawer"
                    initial={{ x: '100%' }}
                    animate={{ x: 0 }}
                    exit={{ x: '100%' }}
                    transition={{ type: 'spring', damping: 25, stiffness: 200 }}
                    className="fixed top-0 right-0 h-full w-full sm:max-w-md bg-white z-[101] shadow-2xl flex flex-col"
                >
                        {/* Header */}
                        <div className="p-8 border-b border-black/5 flex justify-between items-center bg-surface-low">
                            <div>
                                <h3 className="text-2xl font-black uppercase tracking-tighter text-black">Wishlist<OrangeDot /></h3>
                                <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">{wishlistedItems.length} Saved Items</p>
                            </div>
                            <button onClick={onClose} className="w-10 h-10 rounded-full bg-white flex items-center justify-center hover:bg-black hover:text-white transition-all shadow-sm">
                                <X size={20} />
                            </button>
                        </div>

                        {/* Items */}
                        <div className="flex-1 overflow-y-auto p-8 space-y-6">
                            {wishlistedItems.length === 0 ? (
                                <div className="h-full flex flex-col items-center justify-center text-center space-y-4">
                                    <Heart size={48} className="text-black/5" />
                                    <p className="font-black uppercase text-[10px] tracking-widest text-muted-foreground">Your wishlist is empty</p>
                                    <button onClick={onClose} className="text-primary-accent font-black uppercase text-[10px] tracking-widest hover:underline">Browse Catalogue</button>
                                </div>
                            ) : (
                                wishlistedItems.map((item) => (
                                    <div key={item.id} className="flex gap-4 group">
                                        <div 
                                            className="w-24 h-28 rounded-2xl overflow-hidden bg-surface-low border border-black/5 shrink-0 cursor-zoom-in"
                                            onClick={() => onClickImage?.((item.image && item.image.trim()) ? item.image.trim() : '/logo.png', item.title)}
                                        >
                                            <img src={(item.image && item.image.trim()) ? item.image.trim() : '/logo.png'} className="w-full h-full object-cover" />
                                        </div>
                                        <div className="flex-1">
                                            <span className="text-[8px] font-black uppercase tracking-widest text-primary-accent block mb-1">{item.category}</span>
                                            <h4 className="font-bold uppercase text-sm leading-tight mb-4">{item.title}</h4>
                                            <div className="flex items-center gap-3">
                                                <button 
                                                    onClick={() => onAddToCart({
                                                        id: item.id,
                                                        title: item.title,
                                                        colour: item.colours?.[0] || 'Standard',
                                                        size: item.sizes?.[0] || 'Standard',
                                                        image: item.image
                                                    })}
                                                    className="px-4 py-2 bg-black text-white rounded-lg text-[8px] font-black uppercase tracking-widest hover:bg-primary-accent transition-all"
                                                >
                                                    Add to Bag
                                                </button>
                                                <button 
                                                    onClick={() => toggleWishlist(item.id)}
                                                    className="w-8 h-8 rounded-full border border-black/5 flex items-center justify-center text-black/20 hover:text-red-500 transition-all hover:bg-red-50"
                                                >
                                                    <X size={14} />
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                ))
                            )}
                        </div>
                    </motion.div>
            )}
        </AnimatePresence>
    );
};

const StaffEntranceModal = ({ 
    isOpen, 
    onClose,
    onLogout,
    logoUrl, 
    hasUnsavedChanges, 
    isSavingSettings, 
    saveMessage, 
    handleLogoUpload, 
    saveSettings,
    refreshStore,
    logoReady,
    onClickImage,
    heroImageUrl = '',
    onUpdateHeroImage,
    onResetHeroImage,
    independenceItems,
    onUpdateIndependenceItems,
    seasonalFlags,
    seasonalContent,
    onUpdateSeasonalData
}: { 
    isOpen: boolean; 
    onClose: () => void; 
    onLogout: () => void;
    logoUrl: string;
    hasUnsavedChanges: boolean;
    isSavingSettings: boolean;
    saveMessage: string;
    handleLogoUpload: (e: React.ChangeEvent<HTMLInputElement>) => void;
    saveSettings: () => Promise<void>;
    refreshStore: () => void;
    logoReady: boolean;
    onClickImage?: (imageSrc: string, title?: string) => void;
    heroImageUrl?: string;
    onUpdateHeroImage?: (url: string) => Promise<void>;
    onResetHeroImage?: () => Promise<void>;
    independenceItems?: MerchItem[];
    onUpdateIndependenceItems?: (items: MerchItem[]) => Promise<void>;
    seasonalFlags?: Record<SeasonalSectionKey, boolean>;
    seasonalContent?: Record<SeasonalSectionKey, SeasonalSectionContent>;
    onUpdateSeasonalData?: (flags: Record<SeasonalSectionKey, boolean>, contents: Record<SeasonalSectionKey, SeasonalSectionContent>) => Promise<void>;
}) => {
    const toggleArrayItem = (arr: string[], item: string): string[] =>
        arr.includes(item) ? arr.filter(i => i !== item) : [...arr, item];

    const availableColours = ['Black', 'White', 'Navy', 'Grey', 'Beige', 'Brown', 'Red', 'Green', 'Yellow', 'Blue', 'Pink', 'Orange', 'Forest Green', 'Matte Black'];
    const availableSizes = ['XS', 'S', 'M', 'L', 'XL', 'XXL', 'One Size', 'Standard', '350ml'];
    const categories = [
        'Tops', 'Bottoms', 'Winter', 'Back to School', 'Summer', 'Audio',
        'Independence', 'Christmas', 'Black Friday', 'New Year', 
        'End of Year Hampers', 'School Calendars', 'Company Calendars', 'Sale'
    ];

    const [activeTab, setActiveTab] = useState<'products' | 'seasonal' | 'independence' | 'hero' | 'catalogue' | 'settings'>('products');
    const [editingProduct, setEditingProduct] = useState<ProductProps | null>(null);
    const [productTab, setProductTab] = useState<'manage' | 'add'>('manage');
    
    const [products, setProducts] = useState<ProductProps[]>([]);
    const [isSaving, setIsSaving] = useState(false);
    const [productSaveMessage, setProductSaveMessage] = useState('');
    const [isLoadingProducts, setIsLoadingProducts] = useState(true);

    // Seasonal state
    const [modalSeasonalFlags, setModalSeasonalFlags] = useState<Record<SeasonalSectionKey, boolean>>(() => {
        return seasonalFlags || DEFAULT_SEASONAL_FLAGS;
    });
    const [modalSeasonalContents, setModalSeasonalContents] = useState<Record<SeasonalSectionKey, SeasonalSectionContent>>(() => {
        if (seasonalContent) return seasonalContent;
        const copy: Record<SeasonalSectionKey, SeasonalSectionContent> = {} as any;
        SEASONAL_SECTION_KEYS.forEach(k => {
            copy[k] = JSON.parse(JSON.stringify(SEASONAL_REGISTRY[k].defaultContent));
        });
        return copy;
    });
    const [isSavingSeasonal, setIsSavingSeasonal] = useState(false);
    const [seasonalSaveMessage, setSeasonalSaveMessage] = useState('');

    useEffect(() => {
        if (seasonalFlags) setModalSeasonalFlags(seasonalFlags);
    }, [seasonalFlags]);

    useEffect(() => {
        if (seasonalContent) setModalSeasonalContents(seasonalContent);
    }, [seasonalContent]);

    const handleSaveSeasonalSections = async (
        updatedFlags: Record<SeasonalSectionKey, boolean>,
        updatedContents: Record<SeasonalSectionKey, SeasonalSectionContent>
    ) => {
        setIsSavingSeasonal(true);
        try {
            setModalSeasonalFlags(updatedFlags);
            setModalSeasonalContents(updatedContents);

            if (onUpdateSeasonalData) {
                await onUpdateSeasonalData(updatedFlags, updatedContents);
            }

            // Sync independence section items with localIndepItems
            if (updatedContents.independence?.items) {
                const indepItemsMapped: MerchItem[] = updatedContents.independence.items.map((item, idx) => ({
                    id: item.id || `merch-${idx}`,
                    title: item.title,
                    subtitle: item.description,
                    category: item.category || 'Independence',
                    image: item.image,
                    price: item.price || 'K250'
                }));
                setLocalIndepItems(indepItemsMapped);
                if (onUpdateIndependenceItems) {
                    await onUpdateIndependenceItems(indepItemsMapped);
                }
            }

            setSeasonalSaveMessage('Saved ✓');
            setTimeout(() => setSeasonalSaveMessage(''), 2500);
            refreshStore();
        } catch (err: any) {
            setSeasonalSaveMessage('Error saving: ' + (err.message || 'Failed'));
            setTimeout(() => setSeasonalSaveMessage(''), 3000);
        } finally {
            setIsSavingSeasonal(false);
        }
    };

    // Hero Image State
    const [localHeroUrl, setLocalHeroUrl] = useState<string>(() => {
        return heroImageUrl || (typeof window !== 'undefined' ? localStorage.getItem('sana_mart_hero_image') || '' : '');
    });
    const [isSavingHero, setIsSavingHero] = useState(false);
    const [heroSaveMessage, setHeroSaveMessage] = useState('');

    useEffect(() => {
        if (heroImageUrl !== undefined) {
            setLocalHeroUrl(heroImageUrl);
        }
    }, [heroImageUrl]);

    // Independence Items State
    const [localIndepItems, setLocalIndepItems] = useState<MerchItem[]>(() => {
        return (independenceItems && independenceItems.length > 0) ? independenceItems : getSavedIndependenceItems();
    });
    const [isSavingIndep, setIsSavingIndep] = useState(false);
    const [indepSaveMessage, setIndepSaveMessage] = useState('');

    useEffect(() => {
        if (independenceItems && independenceItems.length > 0) {
            setLocalIndepItems(independenceItems);
        }
    }, [independenceItems]);

    const mapProduct = (p: any): ProductProps => ({
        id: p.id,
        title: p.title,
        category: p.category,
        image: p.image,
        description: p.description,
        price: p.price,
        badge: p.badge,
        badgeVariant: p.badge_variant,
        colours: p.colours || [],
        sizes: p.sizes || [],
        is_active: p.is_active,
        sort_order: p.sort_order,
        delay: 0
    });

    useEffect(() => {
        if (!isOpen) return;

        const loadProducts = async () => {
            setIsLoadingProducts(true);
            try {
                let dbProducts: ProductProps[] = [];
                if (isSupabaseConfigured) {
                    const { data } = await supabase
                        .from('products')
                        .select('*')
                        .order('sort_order', { ascending: true });
                    if (data && data.length > 0) dbProducts = data.map(mapProduct);
                }

                // Merge any locally saved custom products
                try {
                    const customRaw = localStorage.getItem('sana_mart_custom_products');
                    if (customRaw) {
                        const parsedCustom: ProductProps[] = JSON.parse(customRaw);
                        const existingIds = new Set(dbProducts.map(p => p.id));
                        parsedCustom.forEach(cp => {
                            if (!existingIds.has(cp.id)) dbProducts.push(cp);
                        });
                    }
                } catch { /* ignore */ }

                if (dbProducts.length > 0) {
                    setProducts(dbProducts);
                }
            } catch (err) {
                console.warn('Admin loadProducts:', err);
            } finally {
                setIsLoadingProducts(false);
            }
        };

        loadProducts();

        if (!isSupabaseConfigured) return;

        const channelId = `admin_products_${Math.random().toString(36).substring(2, 9)}`;
        const channel = supabase
            .channel(channelId)
            .on('postgres_changes', { event: '*', schema: 'public', table: 'products' }, loadProducts)
            .subscribe();

        return () => {
            supabase.removeChannel(channel);
        };
    }, [isOpen]);

    const [newProduct, setNewProduct] = useState({
        title: '',
        category: 'Tops',
        image: '',
        description: '',
        price: '',
        badge: '',
        badgeVariant: 'primary' as any,
        colours: [] as string[],
        sizes: [] as string[]
    });

    const updateLocalCustomProducts = (prod: ProductProps) => {
        try {
            const raw = localStorage.getItem('sana_mart_custom_products');
            const list: ProductProps[] = raw ? JSON.parse(raw) : [];
            const idx = list.findIndex(p => p.id === prod.id);
            if (idx >= 0) {
                list[idx] = prod;
            } else {
                list.push(prod);
            }
            localStorage.setItem('sana_mart_custom_products', JSON.stringify(list));
        } catch { /* ignore */ }
    };

    const handleFileImage = async (e: React.ChangeEvent<HTMLInputElement>, isEditing: boolean) => {
        const file = e.target.files?.[0];
        if (!file) return;

        try {
            // Compress and convert to base64 Data URL (guarantees persistent display across reloads)
            const base64Url = await compressImageToBase64(file, 1200, 0.85);

            if (isEditing && editingProduct) {
                setEditingProduct({ ...editingProduct, image: base64Url });
            } else {
                setNewProduct({ ...newProduct, image: base64Url });
            }

            // Also attempt storage upload in background if Supabase is active
            if (isSupabaseConfigured) {
                try {
                    const fileName = `product-${Date.now()}-${Math.random().toString(36).slice(2)}.jpg`;
                    const { error: uploadError } = await supabase.storage
                        .from('product-images')
                        .upload(fileName, file, { upsert: false, contentType: file.type || 'image/jpeg' });

                    if (!uploadError) {
                        const { data: urlData } = supabase.storage
                            .from('product-images')
                            .getPublicUrl(fileName);

                        if (urlData?.publicUrl) {
                            if (isEditing && editingProduct) {
                                setEditingProduct(prev => prev ? { ...prev, image: urlData.publicUrl } : null);
                            } else {
                                setNewProduct(prev => ({ ...prev, image: urlData.publicUrl }));
                            }
                        }
                    }
                } catch { /* keep base64 */ }
            }
        } catch (err) {
            console.warn('Image processing failed:', err);
        }
    };

    const handleProductDrop = async (e: React.DragEvent) => {
        e.preventDefault();
        const file = e.dataTransfer.files?.[0];
        if (!file) return;

        try {
            const base64Url = await compressImageToBase64(file, 1200, 0.85);
            if (editingProduct) {
                setEditingProduct({ ...editingProduct, image: base64Url });
            } else {
                setNewProduct({ ...newProduct, image: base64Url });
            }
        } catch (err) {
            console.warn('Product drop processing failed:', err);
        }
    };

    const handleSaveProduct = async () => {
        if (isSaving) return;
        setIsSaving(true);
        try {
            if (editingProduct) {
                if (!editingProduct.title.trim()) throw new Error('Title required');

                const updatePayload: any = {
                    title: editingProduct.title,
                    category: editingProduct.category,
                    image: editingProduct.image,
                    badge: editingProduct.badge,
                    badge_variant: editingProduct.badgeVariant,
                    colours: editingProduct.colours,
                    sizes: editingProduct.sizes
                };
                if (editingProduct.description !== undefined) updatePayload.description = editingProduct.description;
                if (editingProduct.price !== undefined) updatePayload.price = editingProduct.price;

                if (isSupabaseConfigured) {
                    try {
                        const { error } = await supabase
                            .from('products')
                            .update(updatePayload)
                            .eq('id', editingProduct.id);

                        if (error) {
                            // If price or description column doesn't exist, retry with base columns
                            await supabase
                                .from('products')
                                .update({
                                    title: editingProduct.title,
                                    category: editingProduct.category,
                                    image: editingProduct.image,
                                    badge: editingProduct.badge,
                                    badge_variant: editingProduct.badgeVariant,
                                    colours: editingProduct.colours,
                                    sizes: editingProduct.sizes
                                })
                                .eq('id', editingProduct.id);
                        }
                    } catch (dbErr) {
                        console.warn('Supabase product update error, keeping locally:', dbErr);
                    }
                }

                // Update local state and localStorage
                setProducts(prev => prev.map(p => p.id === editingProduct.id ? { ...editingProduct } : p));
                updateLocalCustomProducts(editingProduct);
                try {
                    localStorage.removeItem('sana_mart_products_cache_v5');
                } catch { /* ignore */ }

                setProductSaveMessage('Product updated successfully!');
                setTimeout(() => setProductSaveMessage(''), 2500);
                refreshStore();
                setEditingProduct(null);
                setProductTab('manage');
            } else {
                if (!newProduct.title.trim()) throw new Error('Title required');
                const generatedId = `p-custom-${Date.now()}`;

                const insertPayload: any = {
                    title: newProduct.title,
                    category: newProduct.category,
                    image: newProduct.image || '/logo.png',
                    badge: newProduct.badge,
                    badge_variant: newProduct.badgeVariant,
                    colours: newProduct.colours,
                    sizes: newProduct.sizes,
                    is_active: true,
                    sort_order: products.length
                };
                if (newProduct.description) insertPayload.description = newProduct.description;
                if (newProduct.price) insertPayload.price = newProduct.price;

                let savedProduct: ProductProps = {
                    id: generatedId,
                    title: newProduct.title,
                    category: newProduct.category,
                    image: newProduct.image || '/logo.png',
                    description: newProduct.description,
                    price: newProduct.price,
                    badge: newProduct.badge,
                    badgeVariant: newProduct.badgeVariant,
                    colours: newProduct.colours,
                    sizes: newProduct.sizes,
                    is_active: true,
                    sort_order: products.length
                };

                if (isSupabaseConfigured) {
                    try {
                        const { data, error } = await supabase
                            .from('products')
                            .insert([insertPayload])
                            .select()
                            .single();

                        if (error) {
                            // Retry without optional columns if schema differs
                            const { data: fbData } = await supabase
                                .from('products')
                                .insert([{
                                    title: newProduct.title,
                                    category: newProduct.category,
                                    image: newProduct.image || '/logo.png',
                                    badge: newProduct.badge,
                                    badge_variant: newProduct.badgeVariant,
                                    colours: newProduct.colours,
                                    sizes: newProduct.sizes,
                                    is_active: true,
                                    sort_order: products.length
                                }])
                                .select()
                                .single();
                            if (fbData) savedProduct = { ...savedProduct, id: fbData.id };
                        } else if (data) {
                            savedProduct = { ...savedProduct, id: data.id };
                        }
                    } catch (dbErr) {
                        console.warn('Supabase product insert error, saved locally:', dbErr);
                    }
                }

                setProducts(prev => [...prev, savedProduct]);
                updateLocalCustomProducts(savedProduct);
                try {
                    localStorage.removeItem('sana_mart_products_cache_v5');
                } catch { /* ignore */ }

                setProductSaveMessage('Product added to catalogue!');
                setTimeout(() => setProductSaveMessage(''), 2500);
                refreshStore();
                setNewProduct({
                    title: '',
                    category: 'Tops',
                    image: '',
                    description: '',
                    price: '',
                    badge: '',
                    badgeVariant: 'primary' as any,
                    colours: [],
                    sizes: []
                });
                setProductTab('manage');
            }
        } catch (err: any) {
            setProductSaveMessage('Error: ' + err.message);
            setTimeout(() => setProductSaveMessage(''), 3000);
        } finally {
            setIsSaving(false);
        }
    };

    const handleDeleteProduct = async (id: string, title: string) => {
        if (confirm(`Soft delete "${title}"? This will hide it from visitors.`)) {
            if (isSupabaseConfigured) {
                try {
                    await supabase
                        .from('products')
                        .update({ is_active: false })
                        .eq('id', id);
                } catch { /* ignore */ }
            }
            try {
                localStorage.removeItem('sana_mart_products_cache_v5');
            } catch { /* ignore */ }
            setProducts(prev => prev.map(p => p.id === id ? { ...p, is_active: false } : p));
            refreshStore();
        }
    };

    const toggleVisibility = async (id: string, currentStatus: boolean) => {
        if (isSupabaseConfigured) {
            try {
                await supabase
                    .from('products')
                    .update({ is_active: !currentStatus })
                    .eq('id', id);
            } catch { /* ignore */ }
        }
        setProducts(prev => prev.map(p => p.id === id ? { ...p, is_active: !currentStatus } : p));
        refreshStore();
    };

    // Hero Image Upload from Device
    const [isHeroDragging, setIsHeroDragging] = useState(false);

    const handleHeroFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        try {
            const base64Url = await compressImageToBase64(file, 1600, 0.88);
            setLocalHeroUrl(base64Url);
            setHeroSaveMessage('Photo loaded! Adaptive gradient automatically applied. Click "Save Hero Image" to publish.');
            setTimeout(() => setHeroSaveMessage(''), 4000);
        } catch (err) {
            console.warn('Hero file upload failed:', err);
        }
    };

    const handleHeroDrop = async (e: React.DragEvent) => {
        e.preventDefault();
        setIsHeroDragging(false);
        const file = e.dataTransfer.files?.[0];
        if (!file) return;

        try {
            const base64Url = await compressImageToBase64(file, 1600, 0.88);
            setLocalHeroUrl(base64Url);
            setHeroSaveMessage('Photo dropped! Adaptive gradient automatically applied. Click "Save Hero Image" to publish.');
            setTimeout(() => setHeroSaveMessage(''), 4000);
        } catch (err) {
            console.warn('Hero drop failed:', err);
        }
    };

    const handleSaveHeroImage = async () => {
        setIsSavingHero(true);
        try {
            if (onUpdateHeroImage) {
                await onUpdateHeroImage(localHeroUrl);
            } else {
                localStorage.setItem('sana_mart_hero_image', localHeroUrl);
            }
            setHeroSaveMessage('Hero image saved with adaptive gradient ✓');
            setTimeout(() => setHeroSaveMessage(''), 2500);
        } catch (err: any) {
            setHeroSaveMessage('Error saving hero: ' + (err.message || 'Failed'));
            setTimeout(() => setHeroSaveMessage(''), 3000);
        } finally {
            setIsSavingHero(false);
        }
    };

    const handleResetHeroImageAction = async () => {
        if (confirm('Revert hero section to default curated product image?')) {
            if (onResetHeroImage) {
                await onResetHeroImage();
            } else {
                localStorage.removeItem('sana_mart_hero_image');
            }
            setLocalHeroUrl('');
            setHeroSaveMessage('Reverted to default ✓');
            setTimeout(() => setHeroSaveMessage(''), 2500);
        }
    };

    // Independence Drop Handlers
    const handleIndepItemFileUpload = async (index: number, e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        try {
            const base64Url = await compressImageToBase64(file, 1200, 0.85);
            setLocalIndepItems(prev => {
                const next = [...prev];
                next[index] = { ...next[index], image: base64Url };
                return next;
            });
        } catch (err) {
            console.warn('Independence file upload failed:', err);
        }
    };

    const handleIndepItemDrop = async (index: number, e: React.DragEvent) => {
        e.preventDefault();
        const file = e.dataTransfer.files?.[0];
        if (!file) return;

        try {
            const base64Url = await compressImageToBase64(file, 1200, 0.85);
            setLocalIndepItems(prev => {
                const next = [...prev];
                next[index] = { ...next[index], image: base64Url };
                return next;
            });
        } catch (err) {
            console.warn('Independence drop upload failed:', err);
        }
    };

    const handleUpdateIndepField = (index: number, field: keyof MerchItem, value: string) => {
        setLocalIndepItems(prev => {
            const next = [...prev];
            next[index] = { ...next[index], [field]: value };
            return next;
        });
    };

    const handleAddIndepItem = () => {
        const newItem: MerchItem = {
            id: `merch-item-${Date.now()}`,
            title: 'Independence Edition Drop',
            subtitle: 'Limited Zambian independence commemorative release.',
            category: 'Commemorative · Official Drop',
            price: 'K200',
            image: INDEPENDENCE_IMAGES.tee,
            fallbackIcon: 'checkroom'
        };
        setLocalIndepItems(prev => [...prev, newItem]);
    };

    const handleRemoveIndepItem = (index: number) => {
        if (localIndepItems.length <= 1) {
            alert('At least one item is required in the drop.');
            return;
        }
        setLocalIndepItems(prev => prev.filter((_, i) => i !== index));
    };

    const handleSaveIndependenceDrop = async () => {
        setIsSavingIndep(true);
        try {
            // 1. Save independence showcase items to localStorage & notify
            if (onUpdateIndependenceItems) {
                await onUpdateIndependenceItems(localIndepItems);
            } else {
                localStorage.setItem(INDEPENDENCE_STORAGE_KEY, JSON.stringify(localIndepItems));
                window.dispatchEvent(new CustomEvent('sana_mart_independence_updated'));
            }

            // 2. Also mirror into catalogue custom products so catalogue cards immediately sync
            try {
                const rawCustom = localStorage.getItem('sana_mart_custom_products');
                let customList: ProductProps[] = rawCustom ? JSON.parse(rawCustom) : [];
                
                localIndepItems.forEach((item, idx) => {
                    const mappedId = (item.id === 'merch-tee' || idx === 0)
                        ? 'p-indep-tee'
                        : (item.id === 'merch-cap' || idx === 1)
                            ? 'p-indep-cap'
                            : (item.id === 'merch-mug' || idx === 2)
                                ? 'p-indep-mug'
                                : (item.id.startsWith('p-indep-') ? item.id : `p-indep-${item.id || idx}`);

                    const existingIdx = customList.findIndex(p => p.id === mappedId);
                    const updatedProduct: ProductProps = {
                        id: mappedId,
                        title: item.title,
                        category: 'Independence',
                        image: item.image,
                        description: item.subtitle,
                        price: item.price || 'K250',
                        badge: idx === 0 ? '24 Oct' : idx === 1 ? 'Limited' : 'Edition',
                        badgeVariant: 'new',
                        colours: idx === 0 ? ['Black', 'Forest Green', 'White'] : idx === 1 ? ['Forest Green', 'Black'] : ['Matte Black'],
                        sizes: idx === 0 ? ['S', 'M', 'L', 'XL', 'XXL'] : idx === 1 ? ['One Size'] : ['350ml'],
                        isPromo: true,
                        is_active: true,
                        expiryDate: '2026-10-25'
                    };

                    if (existingIdx >= 0) {
                        customList[existingIdx] = updatedProduct;
                    } else {
                        customList.push(updatedProduct);
                    }
                });

                localStorage.setItem('sana_mart_custom_products', JSON.stringify(customList));
                localStorage.removeItem('sana_mart_products_cache_v5');
            } catch { /* ignore */ }

            refreshStore();
            setIndepSaveMessage('Wear Your Independence Drop & Catalogue updated ✓');
            setTimeout(() => setIndepSaveMessage(''), 2500);
        } catch (err: any) {
            setIndepSaveMessage('Error saving: ' + (err.message || 'Failed'));
            setTimeout(() => setIndepSaveMessage(''), 3000);
        } finally {
            setIsSavingIndep(false);
        }
    };

    const handleResetIndependenceDrop = async () => {
        if (confirm('Reset Independence drop items to original commemorative defaults?')) {
            if (onUpdateIndependenceItems) {
                await onUpdateIndependenceItems(DEFAULT_INDEPENDENCE_MERCH_ITEMS);
            } else {
                localStorage.setItem(INDEPENDENCE_STORAGE_KEY, JSON.stringify(DEFAULT_INDEPENDENCE_MERCH_ITEMS));
                window.dispatchEvent(new CustomEvent('sana_mart_independence_updated'));
            }
            try {
                localStorage.removeItem('sana_mart_products_cache_v5');
            } catch { /* ignore */ }
            setLocalIndepItems(DEFAULT_INDEPENDENCE_MERCH_ITEMS);
            refreshStore();
            setIndepSaveMessage('Reset to defaults ✓');
            setTimeout(() => setIndepSaveMessage(''), 2500);
        }
    };

    return (
        <AnimatePresence>
            {isOpen && (
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/90 backdrop-blur-xl p-0 md:p-6 lg:p-10"
                >
                    <motion.div
                        initial={{ scale: 0.95, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        exit={{ scale: 0.95, opacity: 0 }}
                        className="bg-white w-full h-full md:h-auto md:max-w-7xl md:rounded-[3rem] shadow-2xl relative overflow-hidden flex flex-col md:flex-row max-h-screen md:max-h-[92vh]"
                    >
                        {/* Close Button */}
                        <button 
                            onClick={onClose} 
                            className="absolute top-5 right-5 z-50 w-10 h-10 rounded-full bg-surface-low border border-black/5 flex items-center justify-center hover:bg-black hover:text-white transition-colors cursor-pointer"
                            title="Close Site Control"
                        >
                            <X size={18} />
                        </button>

                        {/* Sidebar */}
                        <div className="w-full md:w-72 bg-surface-low border-r border-black/5 p-6 md:p-8 flex flex-col pt-16 md:pt-20 shrink-0">
                            <div className="mb-6 px-3">
                                <h4 className="font-headline font-black text-xl text-black uppercase tracking-tight">Site Controls<OrangeDot /></h4>
                                <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground mt-0.5">Sana Mart Management</p>
                            </div>

                            <div className="flex flex-col gap-2">
                                {[
                                    { id: 'products', label: 'Products & Catalogue', icon: ShoppingBag },
                                    { id: 'seasonal', label: 'Seasonal Sections', icon: Calendar },
                                    { id: 'independence', label: 'Independence Drop', icon: Sparkles },
                                    { id: 'hero', label: 'Hero Image', icon: ImageIcon },
                                    { id: 'catalogue', label: 'Catalogue Grid', icon: ChevronRight },
                                    { id: 'settings', label: 'Site Settings', icon: Settings }
                                ].map(tab => (
                                    <button 
                                        key={tab.id}
                                        onClick={() => setActiveTab(tab.id as any)}
                                        className={`flex items-center gap-3.5 px-5 py-3.5 rounded-2xl font-headline font-black text-[10px] uppercase tracking-widest transition-all cursor-pointer ${
                                            activeTab === tab.id 
                                                ? 'bg-black text-white shadow-lg' 
                                                : 'text-muted-foreground hover:bg-black/5 hover:text-black'
                                        }`}
                                    >
                                        <tab.icon size={16} className={activeTab === tab.id ? 'text-[#FF5C2F]' : ''} />
                                        <span>{tab.label}</span>
                                    </button>
                                ))}
                            </div>
                            
                            <div className="mt-auto pt-8 text-center border-t border-black/5">
                                <p className="text-[9px] font-black uppercase tracking-widest text-[#FF5C2F] mb-4 flex items-center justify-center gap-1.5">
                                    <span className="w-2 h-2 rounded-full bg-[#FF5C2F] animate-pulse" />
                                    Admin Active
                                </p>
                                <button
                                    onClick={onLogout}
                                    className="w-full py-3 border border-black/10 rounded-xl text-[9px] font-black uppercase tracking-widest hover:bg-red-50 hover:text-red-500 transition-all flex items-center justify-center gap-2 cursor-pointer"
                                >
                                    <X size={12} />
                                    Exit Controls
                                </button>
                            </div>
                        </div>

                        {/* Main Panel */}
                        <div className="flex-1 p-6 md:p-12 overflow-y-auto max-h-[calc(100vh-100px)] md:max-h-[92vh] pt-14 md:pt-14">

                        {/* 1. PRODUCTS TAB */}
                        {activeTab === 'products' && (
                            <div className="space-y-8">
                                <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-black/5 pb-6">
                                    <div>
                                        <h3 className="text-2xl md:text-3xl font-headline font-black uppercase tracking-tighter">Catalogue & Products<OrangeDot /></h3>
                                        <p className="text-xs text-muted-foreground mt-1">Add, edit, upload product photos, and set names, descriptions & prices.</p>
                                    </div>
                                    <div className="flex items-center gap-3">
                                        <button
                                            type="button"
                                            onClick={() => { setProductTab('manage'); setEditingProduct(null); }}
                                            className={`px-5 py-2.5 rounded-xl font-black text-[10px] uppercase tracking-widest transition-all cursor-pointer ${productTab === 'manage' ? 'bg-black text-white' : 'bg-surface-low border border-black/10 text-muted-foreground'}`}
                                        >
                                            Manage ({products.length})
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => { 
                                                setProductTab('add'); 
                                                setEditingProduct(null); 
                                                setNewProduct({ title: '', category: 'Tops', image: '', description: '', price: '', badge: '', badgeVariant: 'primary', colours: [], sizes: [] }); 
                                            }}
                                            className={`px-5 py-2.5 rounded-xl font-black text-[10px] uppercase tracking-widest transition-all cursor-pointer ${productTab === 'add' ? 'bg-primary-accent text-white' : 'bg-surface-low border border-black/10 text-muted-foreground'}`}
                                        >
                                            + Add New Product
                                        </button>
                                    </div>
                                </div>

                                {/* MANAGE LIST */}
                                {productTab === 'manage' && !editingProduct && (
                                    <div className="space-y-3">
                                        {isLoadingProducts ? (
                                            Array.from({ length: 4 }).map((_, i) => (
                                                <div key={i} className="flex items-center gap-4 p-4 bg-white border border-black/5 rounded-2xl animate-pulse">
                                                    <div className="w-16 h-16 rounded-xl bg-surface-mid shrink-0" />
                                                    <div className="flex-1 space-y-2">
                                                        <div className="h-4 w-1/3 bg-surface-mid rounded-full" />
                                                        <div className="h-3 w-1/4 bg-surface-mid rounded-full" />
                                                    </div>
                                                </div>
                                            ))
                                        ) : products.length === 0 ? (
                                            <p className="text-muted-foreground text-sm text-center py-10">No products yet. Click "+ Add New Product" to create one.</p>
                                        ) : (
                                            products.map((p) => (
                                            <div key={p.id} className={`flex items-center gap-4 p-4 bg-white border border-black/5 rounded-2xl group hover:shadow-xs transition-shadow ${!p.is_active ? 'opacity-50 grayscale' : ''}`}>
                                                {/* Thumbnail */}
                                                <div className="w-16 h-16 rounded-xl overflow-hidden shrink-0 bg-surface-low border border-black/5">
                                                    {p.image && p.image.trim() !== '' ? (
                                                        <img src={p.image.trim()} className="w-full h-full object-cover" alt={p.title} />
                                                    ) : (
                                                        <div className="w-full h-full flex items-center justify-center text-muted-foreground text-[10px]">No img</div>
                                                    )}
                                                </div>
                                                {/* Info */}
                                                <div className="flex-1 min-w-0">
                                                    <div className="flex items-center gap-2">
                                                        <p className="font-headline font-bold text-sm uppercase tracking-tight truncate">{p.title}</p>
                                                        {p.price && <span className="text-xs font-bold text-black font-headline">({p.price})</span>}
                                                        {!p.is_active && <span className="bg-red-500 text-white text-[7px] px-2 py-0.5 rounded-full font-black uppercase">Hidden</span>}
                                                    </div>
                                                    <p className="text-[10px] text-primary-accent uppercase tracking-widest font-bold mt-0.5">{p.category}</p>
                                                    {p.description && (
                                                        <p className="text-xs text-muted-foreground truncate max-w-md mt-0.5">{p.description}</p>
                                                    )}
                                                </div>
                                                {/* Actions */}
                                                <div className="flex gap-2 shrink-0">
                                                    <button
                                                        type="button"
                                                        onClick={() => toggleVisibility(p.id, !!p.is_active)}
                                                        className={`w-9 h-9 rounded-xl flex items-center justify-center transition-all cursor-pointer ${p.is_active ? 'bg-green-500/10 text-green-600 hover:bg-green-500 hover:text-white' : 'bg-red-500/10 text-red-600 hover:bg-red-500 hover:text-white'}`}
                                                        title={p.is_active ? "Hide Product" : "Show Product"}
                                                    >
                                                        {p.is_active ? <Eye size={15} /> : <EyeOff size={15} />}
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => {
                                                            setEditingProduct({ ...p });
                                                            setProductTab('add');
                                                        }}
                                                        className="px-3.5 py-1.5 bg-black text-white rounded-xl text-[9px] font-black uppercase tracking-widest hover:bg-primary-accent transition-all cursor-pointer"
                                                    >
                                                        Edit
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => handleDeleteProduct(p.id, p.title)}
                                                        className="px-3.5 py-1.5 bg-red-500/10 text-red-600 hover:bg-red-500 hover:text-white rounded-xl text-[9px] font-black uppercase tracking-widest transition-all cursor-pointer"
                                                    >
                                                        Delete
                                                    </button>
                                                </div>
                                            </div>
                                            ))
                                        )}
                                    </div>
                                )}

                                {/* ADD / EDIT PRODUCT FORM */}
                                {productTab === 'add' && (
                                    <div className="bg-surface-low p-6 md:p-10 rounded-3xl border border-black/5 space-y-8">
                                        {editingProduct && (
                                            <div className="flex items-center justify-between pb-4 border-b border-black/5">
                                                <p className="text-xs font-headline font-black uppercase tracking-wider text-primary-accent">
                                                    Editing Product: <span className="text-black">{editingProduct.title}</span>
                                                </p>
                                                <button
                                                    type="button"
                                                    onClick={() => { setEditingProduct(null); setProductTab('manage'); }}
                                                    className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground hover:text-black transition-colors cursor-pointer"
                                                >
                                                    ← Back to list
                                                </button>
                                            </div>
                                        )}

                                        <div className="grid lg:grid-cols-2 gap-8">
                                            <div className="space-y-5">
                                                <div className="space-y-1.5">
                                                    <label className="text-[10px] font-black tracking-widest uppercase text-muted-foreground ml-1">Product Title / Name *</label>
                                                    <input
                                                        type="text"
                                                        value={editingProduct ? editingProduct.title : newProduct.title}
                                                        onChange={e => editingProduct
                                                            ? setEditingProduct({ ...editingProduct, title: e.target.value })
                                                            : setNewProduct({ ...newProduct, title: e.target.value })
                                                        }
                                                        className="w-full bg-white border border-black/10 rounded-2xl px-5 py-3.5 text-sm outline-none focus:ring-2 ring-primary-accent/20"
                                                        placeholder="e.g. Vintage Lusaka Graphic Tee"
                                                    />
                                                </div>

                                                <div className="grid grid-cols-2 gap-4">
                                                    <div className="space-y-1.5">
                                                        <label className="text-[10px] font-black tracking-widest uppercase text-muted-foreground ml-1">Category</label>
                                                        <select
                                                            value={editingProduct ? editingProduct.category : newProduct.category}
                                                            onChange={e => editingProduct
                                                                ? setEditingProduct({ ...editingProduct, category: e.target.value })
                                                                : setNewProduct({ ...newProduct, category: e.target.value })
                                                            }
                                                            className="w-full bg-white border border-black/10 rounded-2xl px-4 py-3.5 text-sm appearance-none outline-none"
                                                        >
                                                            {categories.map(c => <option key={c} value={c}>{c}</option>)}
                                                        </select>
                                                    </div>

                                                    <div className="space-y-1.5">
                                                        <label className="text-[10px] font-black tracking-widest uppercase text-muted-foreground ml-1">Price (ZMW)</label>
                                                        <input
                                                            type="text"
                                                            value={editingProduct ? (editingProduct.price || '') : (newProduct.price || '')}
                                                            onChange={e => editingProduct
                                                                ? setEditingProduct({ ...editingProduct, price: e.target.value })
                                                                : setNewProduct({ ...newProduct, price: e.target.value })
                                                            }
                                                            className="w-full bg-white border border-black/10 rounded-2xl px-4 py-3.5 text-sm outline-none focus:ring-2 ring-primary-accent/20"
                                                            placeholder="e.g. K250 or 250"
                                                        />
                                                    </div>
                                                </div>

                                                <div className="space-y-1.5">
                                                    <label className="text-[10px] font-black tracking-widest uppercase text-muted-foreground ml-1">Product Description</label>
                                                    <textarea
                                                        rows={3}
                                                        value={editingProduct ? (editingProduct.description || '') : (newProduct.description || '')}
                                                        onChange={e => editingProduct
                                                            ? setEditingProduct({ ...editingProduct, description: e.target.value })
                                                            : setNewProduct({ ...newProduct, description: e.target.value })
                                                        }
                                                        className="w-full bg-white border border-black/10 rounded-2xl px-5 py-3 text-sm outline-none focus:ring-2 ring-primary-accent/20 resize-none leading-relaxed"
                                                        placeholder="e.g. Heavyweight 100% combed cotton, custom drop-shoulder fit, tailored in Lusaka."
                                                    />
                                                </div>

                                                <div className="grid grid-cols-2 gap-4">
                                                    <div className="space-y-1.5">
                                                        <label className="text-[10px] font-black tracking-widest uppercase text-muted-foreground ml-1">Badge</label>
                                                        <input
                                                            type="text"
                                                            value={(editingProduct ? editingProduct.badge : newProduct.badge) || ''}
                                                            onChange={e => editingProduct
                                                                ? setEditingProduct({ ...editingProduct, badge: e.target.value })
                                                                : setNewProduct({ ...newProduct, badge: e.target.value })
                                                            }
                                                            className="w-full bg-white border border-black/10 rounded-2xl px-4 py-3.5 text-sm outline-none"
                                                            placeholder="e.g. New, Hot, Sale"
                                                        />
                                                    </div>

                                                    <div className="space-y-1.5">
                                                        <label className="text-[10px] font-black tracking-widest uppercase text-muted-foreground ml-1">Badge Style</label>
                                                        <select
                                                            value={editingProduct ? editingProduct.badgeVariant : newProduct.badgeVariant}
                                                            onChange={e => editingProduct
                                                                ? setEditingProduct({ ...editingProduct, badgeVariant: e.target.value as any })
                                                                : setNewProduct({ ...newProduct, badgeVariant: e.target.value as any })
                                                            }
                                                            className="w-full bg-white border border-black/10 rounded-2xl px-4 py-3.5 text-sm appearance-none outline-none"
                                                        >
                                                            <option value="primary">Orange (Default)</option>
                                                            <option value="sale">Red (Sale)</option>
                                                            <option value="new">Black (New)</option>
                                                        </select>
                                                    </div>
                                                </div>

                                                <div className="space-y-2">
                                                    <label className="text-[10px] font-black tracking-widest uppercase text-muted-foreground ml-1">Available Colours</label>
                                                    <div className="flex flex-wrap gap-1.5">
                                                        {availableColours.map(c => {
                                                            const active = editingProduct
                                                                ? editingProduct.colours?.includes(c)
                                                                : newProduct.colours.includes(c);
                                                            return (
                                                                <button
                                                                    type="button"
                                                                    key={c}
                                                                    onClick={() => editingProduct
                                                                        ? setEditingProduct({ ...editingProduct, colours: toggleArrayItem(editingProduct.colours || [], c) })
                                                                        : setNewProduct({ ...newProduct, colours: toggleArrayItem(newProduct.colours, c) })
                                                                    }
                                                                    className={`px-3 py-1.5 rounded-lg text-[9px] font-bold uppercase tracking-wider border cursor-pointer transition-all ${
                                                                        active ? 'bg-black text-white border-black' : 'bg-white text-neutral-600 border-neutral-200 hover:border-black'
                                                                    }`}
                                                                >
                                                                    {c}
                                                                </button>
                                                            );
                                                        })}
                                                    </div>
                                                </div>

                                                <div className="space-y-2">
                                                    <label className="text-[10px] font-black tracking-widest uppercase text-muted-foreground ml-1">Sizes</label>
                                                    <div className="flex flex-wrap gap-1.5">
                                                        {availableSizes.map(s => {
                                                            const active = editingProduct
                                                                ? editingProduct.sizes?.includes(s)
                                                                : newProduct.sizes.includes(s);
                                                            return (
                                                                <button
                                                                    type="button"
                                                                    key={s}
                                                                    onClick={() => editingProduct
                                                                        ? setEditingProduct({ ...editingProduct, sizes: toggleArrayItem(editingProduct.sizes || [], s) })
                                                                        : setNewProduct({ ...newProduct, sizes: toggleArrayItem(newProduct.sizes, s) })
                                                                    }
                                                                    className={`px-3 py-1.5 rounded-lg text-[9px] font-bold uppercase tracking-wider border cursor-pointer transition-all ${
                                                                        active ? 'bg-primary-accent text-white border-primary-accent' : 'bg-white text-neutral-600 border-neutral-200 hover:border-black'
                                                                    }`}
                                                                >
                                                                    {s}
                                                                </button>
                                                            );
                                                        })}
                                                    </div>
                                                </div>
                                            </div>

                                            {/* Image Upload Column */}
                                            <div className="space-y-5">
                                                <div className="space-y-2">
                                                    <label className="text-[10px] font-black tracking-widest uppercase text-muted-foreground ml-1">Product Photo</label>
                                                    <div className="flex flex-col gap-3">
                                                        <label 
                                                            onDragOver={(e) => e.preventDefault()}
                                                            onDrop={handleProductDrop}
                                                            className="flex items-center justify-center gap-3 w-full bg-white border-2 border-dashed border-black/15 hover:border-primary-accent/50 rounded-2xl p-6 transition-all cursor-pointer group"
                                                        >
                                                            <Upload size={20} className="text-muted-foreground group-hover:text-primary-accent" />
                                                            <span className="text-xs font-headline font-bold uppercase tracking-wider text-black">Upload or Drag photo from Device</span>
                                                            <input 
                                                                type="file" 
                                                                accept="image/*" 
                                                                className="hidden" 
                                                                onChange={(e) => handleFileImage(e, !!editingProduct)} 
                                                            />
                                                        </label>

                                                        <div className="relative">
                                                            <input
                                                                type="text"
                                                                value={editingProduct ? editingProduct.image : newProduct.image}
                                                                onChange={e => editingProduct
                                                                    ? setEditingProduct({ ...editingProduct, image: e.target.value })
                                                                    : setNewProduct({ ...newProduct, image: e.target.value })
                                                                }
                                                                className="w-full bg-white border border-black/10 rounded-2xl px-4 py-3 text-xs outline-none focus:ring-2 ring-primary-accent/20"
                                                                placeholder="Or paste direct image URL here"
                                                            />
                                                        </div>
                                                    </div>

                                                    {/* Live Preview Card */}
                                                    <div className="relative aspect-[4/3] bg-white border border-black/10 rounded-2xl overflow-hidden mt-3 shadow-xs">
                                                        {((editingProduct ? editingProduct.image : newProduct.image)?.trim()) ? (
                                                            <img
                                                                src={(editingProduct ? editingProduct.image : newProduct.image)!.trim()}
                                                                className="w-full h-full object-cover"
                                                                alt="Product Preview"
                                                            />
                                                        ) : (
                                                            <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-muted-foreground">
                                                                <ImageIcon size={32} className="opacity-40" />
                                                                <span className="text-[10px] font-bold uppercase tracking-wider">No Image Selected</span>
                                                            </div>
                                                        )}
                                                    </div>
                                                </div>

                                                <button
                                                    type="button"
                                                    disabled={isSaving}
                                                    onClick={handleSaveProduct}
                                                    className="w-full bg-black text-white py-4 rounded-2xl font-headline font-black text-xs uppercase tracking-widest hover:bg-primary-accent transition-all shadow-md disabled:opacity-50 cursor-pointer"
                                                >
                                                    {isSaving ? 'Saving Product...' : editingProduct ? 'Update Product' : 'Save New Product'}
                                                </button>

                                                {productSaveMessage && (
                                                    <motion.p 
                                                        initial={{ opacity: 0, y: 5 }}
                                                        animate={{ opacity: 1, y: 0 }}
                                                        className={`text-xs font-bold text-center mt-2 ${productSaveMessage.includes('Error') ? 'text-red-500' : 'text-green-600'}`}
                                                    >
                                                        {productSaveMessage}
                                                    </motion.p>
                                                )}
                                                <p className="text-[10px] text-muted-foreground text-center">Changes save to the live store & device storage immediately.</p>
                                            </div>
                                        </div>
                                    </div>
                                )}
                            </div>
                        )}

                        {/* SEASONAL SECTIONS TAB */}
                        {activeTab === 'seasonal' && (
                            <SeasonalSectionsManager
                                flags={modalSeasonalFlags}
                                contents={modalSeasonalContents}
                                onSave={handleSaveSeasonalSections}
                                isSaving={isSavingSeasonal}
                                saveMessage={seasonalSaveMessage}
                            />
                        )}

                        {/* 2. WEAR YOUR INDEPENDENCE DROP TAB */}
                        {activeTab === 'independence' && (
                            <div className="space-y-8">
                                <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-black/5 pb-6">
                                    <div>
                                        <div className="flex items-center gap-2 mb-1">
                                            <h3 className="text-2xl md:text-3xl font-headline font-black uppercase tracking-tighter">Wear Your Independence<OrangeDot /></h3>
                                            <span className="bg-[#198A00] text-white text-[9px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full">
                                                Campaign Showcase
                                            </span>
                                        </div>
                                        <p className="text-xs text-muted-foreground">
                                            Upload images from your device, update titles, descriptions, and prices for the Independence drop banner and catalogue.
                                        </p>
                                    </div>
                                    <div className="flex items-center gap-3">
                                        <button
                                            type="button"
                                            onClick={handleResetIndependenceDrop}
                                            className="px-4 py-2.5 rounded-xl border border-black/10 text-neutral-600 hover:text-black font-bold text-[10px] uppercase tracking-wider transition-colors cursor-pointer"
                                        >
                                            Reset Defaults
                                        </button>
                                        <button
                                            type="button"
                                            onClick={handleAddIndepItem}
                                            className="px-4 py-2.5 rounded-xl border border-black/10 bg-white hover:bg-neutral-50 font-bold text-[10px] uppercase tracking-wider transition-colors cursor-pointer"
                                        >
                                            + Add Item
                                        </button>
                                        <button
                                            type="button"
                                            disabled={isSavingIndep}
                                            onClick={handleSaveIndependenceDrop}
                                            className="px-6 py-2.5 rounded-xl bg-[#198A00] hover:bg-[#146b00] text-white font-black text-[10px] uppercase tracking-widest transition-all shadow-md cursor-pointer disabled:opacity-50"
                                        >
                                            {isSavingIndep ? 'Saving...' : 'Save Drop Changes'}
                                        </button>
                                    </div>
                                </div>

                                {indepSaveMessage && (
                                    <motion.div
                                        initial={{ opacity: 0, y: -6 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        className={`p-3 rounded-xl text-xs font-bold text-center ${indepSaveMessage.includes('Error') ? 'bg-red-50 text-red-600' : 'bg-emerald-50 text-emerald-700'}`}
                                    >
                                        {indepSaveMessage}
                                    </motion.div>
                                )}

                                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                                    {localIndepItems.map((item, idx) => (
                                        <div key={item.id || idx} className="bg-surface-low rounded-3xl p-5 border border-black/5 flex flex-col justify-between space-y-4">
                                            {/* Item Header */}
                                            <div className="flex items-center justify-between pb-2 border-b border-black/5">
                                                <span className="text-[10px] font-black uppercase tracking-wider text-[#198A00]">
                                                    Drop Item #{idx + 1}
                                                </span>
                                                {localIndepItems.length > 1 && (
                                                    <button
                                                        type="button"
                                                        onClick={() => handleRemoveIndepItem(idx)}
                                                        className="text-[9px] font-bold text-red-500 hover:text-red-700 uppercase cursor-pointer"
                                                    >
                                                        Remove
                                                    </button>
                                                )}
                                            </div>

                                            {/* Image Preview & Upload */}
                                            <div className="space-y-2">
                                                <div 
                                                    onDragOver={(e) => e.preventDefault()}
                                                    onDrop={(e) => handleIndepItemDrop(idx, e)}
                                                    className="relative aspect-[4/3] rounded-2xl overflow-hidden bg-black/80 border border-black/10 group"
                                                >
                                                    <img 
                                                        src={(item.image && item.image.trim()) ? item.image.trim() : '/logo.png'} 
                                                        alt={item.title} 
                                                        className="w-full h-full object-cover" 
                                                    />
                                                    <label className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center cursor-pointer text-white text-center p-3">
                                                        <Upload size={22} className="mb-1 text-[#198A00]" />
                                                        <span className="text-[10px] font-headline font-bold uppercase tracking-wider">Choose or Drop Photo</span>
                                                        <input 
                                                            type="file" 
                                                            accept="image/*" 
                                                            className="hidden" 
                                                            onChange={(e) => handleIndepItemFileUpload(idx, e)} 
                                                        />
                                                    </label>
                                                </div>

                                                <label className="flex items-center justify-center gap-2 w-full py-2 bg-white hover:bg-neutral-50 border border-black/10 rounded-xl text-[10px] font-bold uppercase tracking-wider text-black cursor-pointer transition-colors">
                                                    <Upload size={13} />
                                                    <span>Upload from Device</span>
                                                    <input 
                                                        type="file" 
                                                        accept="image/*" 
                                                        className="hidden" 
                                                        onChange={(e) => handleIndepItemFileUpload(idx, e)} 
                                                    />
                                                </label>
                                            </div>

                                            {/* Form Fields */}
                                            <div className="space-y-3">
                                                <div>
                                                    <label className="block text-[9px] font-bold uppercase tracking-wider text-muted-foreground mb-1">
                                                        Product Name
                                                    </label>
                                                    <input
                                                        type="text"
                                                        value={item.title}
                                                        onChange={(e) => handleUpdateIndepField(idx, 'title', e.target.value)}
                                                        className="w-full bg-white border border-black/10 rounded-xl px-3 py-2 text-xs font-bold outline-none"
                                                        placeholder="Product Name"
                                                    />
                                                </div>

                                                <div className="grid grid-cols-2 gap-2">
                                                    <div>
                                                        <label className="block text-[9px] font-bold uppercase tracking-wider text-muted-foreground mb-1">
                                                            Category / Tag
                                                        </label>
                                                        <input
                                                            type="text"
                                                            value={item.category}
                                                            onChange={(e) => handleUpdateIndepField(idx, 'category', e.target.value)}
                                                            className="w-full bg-white border border-black/10 rounded-xl px-3 py-2 text-xs outline-none"
                                                            placeholder="e.g. Apparel"
                                                        />
                                                    </div>
                                                    <div>
                                                        <label className="block text-[9px] font-bold uppercase tracking-wider text-muted-foreground mb-1">
                                                            Price
                                                        </label>
                                                        <input
                                                            type="text"
                                                            value={item.price || ''}
                                                            onChange={(e) => handleUpdateIndepField(idx, 'price', e.target.value)}
                                                            className="w-full bg-white border border-black/10 rounded-xl px-3 py-2 text-xs font-bold outline-none"
                                                            placeholder="e.g. K250"
                                                        />
                                                    </div>
                                                </div>

                                                <div>
                                                    <label className="block text-[9px] font-bold uppercase tracking-wider text-muted-foreground mb-1">
                                                        Description / Subtitle
                                                    </label>
                                                    <textarea
                                                        rows={2}
                                                        value={item.subtitle}
                                                        onChange={(e) => handleUpdateIndepField(idx, 'subtitle', e.target.value)}
                                                        className="w-full bg-white border border-black/10 rounded-xl px-3 py-2 text-xs outline-none resize-none leading-relaxed"
                                                        placeholder="Product details & material"
                                                    />
                                                </div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}

                        {/* 3. HERO IMAGE TAB */}
                        {activeTab === 'hero' && (
                            <div className="space-y-8">
                                <div className="border-b border-black/5 pb-6">
                                    <h3 className="text-2xl md:text-3xl font-headline font-black uppercase tracking-tighter">Hero Image & Adaptive Gradient<OrangeDot /></h3>
                                    <p className="text-xs text-muted-foreground mt-1 max-w-2xl">
                                        Upload any photo from your device for the Sana Mart storefront hero section. It automatically blends into the clean white page with an adaptive multi-stop editorial gradient on both mobile and desktop.
                                    </p>
                                </div>

                                {heroSaveMessage && (
                                    <motion.div
                                        initial={{ opacity: 0, y: -6 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        className={`p-3 rounded-xl text-xs font-bold text-center ${heroSaveMessage.includes('Error') ? 'bg-red-50 text-red-600' : 'bg-emerald-50 text-emerald-700'}`}
                                    >
                                        {heroSaveMessage}
                                    </motion.div>
                                )}

                                <div className="grid lg:grid-cols-2 gap-8 items-start">
                                    {/* Upload Controls */}
                                    <div className="bg-surface-low p-6 md:p-8 rounded-3xl border border-black/5 space-y-6">
                                        <div className="space-y-2">
                                            <h4 className="font-headline font-bold text-base text-black uppercase">Upload Hero Image</h4>
                                            <p className="text-xs text-muted-foreground">Select an image from your device or paste an image link.</p>
                                        </div>

                                        <label 
                                            onDragOver={(e) => { e.preventDefault(); setIsHeroDragging(true); }}
                                            onDragLeave={() => setIsHeroDragging(false)}
                                            onDrop={handleHeroDrop}
                                            className={`flex flex-col items-center justify-center gap-3 w-full bg-white border-2 border-dashed ${isHeroDragging ? 'border-primary-accent bg-primary-accent/5 ring-4 ring-primary-accent/20' : 'border-black/15 hover:border-primary-accent/50'} rounded-2xl p-8 transition-all cursor-pointer group text-center`}
                                        >
                                            <div className="w-12 h-12 rounded-full bg-neutral-100 group-hover:bg-[#FF5C2F]/10 flex items-center justify-center transition-colors">
                                                <Upload size={22} className="text-neutral-600 group-hover:text-[#FF5C2F]" />
                                            </div>
                                            <div>
                                                <span className="text-xs font-headline font-black uppercase tracking-wider text-black block">
                                                    {isHeroDragging ? 'Drop photo here to upload' : 'Choose or drag photo from Device'}
                                                </span>
                                                <span className="text-[10px] text-muted-foreground mt-1 block">JPG, PNG, WebP supported · Adaptive gradient auto-applied</span>
                                            </div>
                                            <input 
                                                type="file" 
                                                accept="image/*" 
                                                className="hidden" 
                                                onChange={handleHeroFileUpload} 
                                            />
                                        </label>

                                        <div className="space-y-1.5">
                                            <label className="text-[10px] font-black tracking-widest uppercase text-muted-foreground ml-1">Or Direct Image URL</label>
                                            <input
                                                type="text"
                                                value={localHeroUrl}
                                                onChange={(e) => setLocalHeroUrl(e.target.value)}
                                                placeholder="https://images.unsplash.com/..."
                                                className="w-full bg-white border border-black/10 rounded-2xl px-4 py-3 text-xs outline-none focus:ring-2 ring-primary-accent/20"
                                            />
                                        </div>

                                        <div className="flex flex-col sm:flex-row gap-3 pt-2">
                                            <button
                                                type="button"
                                                disabled={isSavingHero}
                                                onClick={handleSaveHeroImage}
                                                className="flex-1 py-3.5 bg-black hover:bg-primary-accent text-white rounded-xl font-headline font-black text-xs uppercase tracking-wider transition-all shadow-md cursor-pointer disabled:opacity-50"
                                            >
                                                {isSavingHero ? 'Saving Hero...' : 'Save Hero Image'}
                                            </button>
                                            {localHeroUrl && (
                                                <button
                                                    type="button"
                                                    onClick={handleResetHeroImageAction}
                                                    className="py-3.5 px-4 bg-white border border-black/10 hover:bg-red-50 hover:text-red-600 text-neutral-600 rounded-xl font-bold text-xs uppercase tracking-wider transition-colors cursor-pointer"
                                                >
                                                    Revert to Default
                                                </button>
                                            )}
                                        </div>
                                    </div>

                                    {/* Live Adaptive Gradient Preview Simulation */}
                                    <div className="bg-white p-6 md:p-8 rounded-3xl border border-black/5 shadow-xs space-y-4">
                                        <div className="flex items-center justify-between">
                                            <h4 className="font-headline font-bold text-sm text-black uppercase tracking-wider">Live Storefront Simulation</h4>
                                            <span className="text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                                                Adaptive Gradient Active
                                            </span>
                                        </div>
                                        <p className="text-[11px] text-muted-foreground">
                                            Notice how the image below smoothly melts into the white page without harsh box cutoffs on any side.
                                        </p>

                                        {/* Simulation Box */}
                                        <div className="relative aspect-[16/10] bg-neutral-100 rounded-2xl overflow-hidden border border-black/5">
                                            <img
                                                src={(localHeroUrl && localHeroUrl.trim()) ? localHeroUrl.trim() : 'https://images.unsplash.com/photo-1542272604-787c3835535d?auto=format&fit=crop&w=1600&q=80'}
                                                alt="Hero Simulation"
                                                className="w-full h-full object-cover block"
                                            />
                                            {/* Adaptive Gradient Overlays */}
                                            <div 
                                                className="absolute inset-0 pointer-events-none bg-[linear-gradient(to_right,#ffffff_0%,rgba(255,255,255,0.85)_12%,rgba(255,255,255,0.35)_28%,transparent_50%)]"
                                            />
                                            <div 
                                                className="absolute inset-x-0 bottom-0 h-24 pointer-events-none bg-[linear-gradient(to_top,#ffffff_0%,rgba(255,255,255,0.6)_35%,transparent_100%)]"
                                            />
                                            <div className="absolute top-4 left-4 bg-white/90 backdrop-blur-md px-3 py-1.5 rounded-lg border border-black/5">
                                                <span className="text-[10px] font-headline font-bold text-black uppercase">Editorial Fade Preview</span>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* 4. CATALOGUE ORDER TAB */}
                        {activeTab === 'catalogue' && (
                            <div className="space-y-8">
                                <div className="border-b border-black/5 pb-6">
                                    <h3 className="text-2xl md:text-3xl font-headline font-black uppercase tracking-tighter">Catalogue Overview<OrangeDot /></h3>
                                    <p className="text-xs text-muted-foreground mt-1">Live order and preview of items visible to shoppers.</p>
                                </div>
                                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                                    {products.map((p, i) => (
                                        <div key={p.id} className={`aspect-[4/5] bg-surface-low rounded-2xl overflow-hidden relative group border border-black/5 ${!p.is_active ? 'opacity-40' : ''}`}>
                                            <img 
                                                src={(p.image && p.image.trim()) ? p.image.trim() : '/logo.png'} 
                                                className="w-full h-full object-cover cursor-zoom-in" 
                                                onClick={() => onClickImage?.((p.image && p.image.trim()) ? p.image.trim() : '/logo.png', p.title)} 
                                            />
                                            <div className="absolute inset-x-0 bottom-0 p-3 bg-gradient-to-t from-black/85 to-transparent text-white">
                                                <p className="text-[10px] font-black uppercase tracking-tight truncate">{p.title}</p>
                                                <p className="text-[9px] text-[#FF5C2F] font-bold uppercase">{p.category} {p.price ? `· ${p.price}` : ''}</p>
                                            </div>
                                            <div className="absolute top-3 left-3 bg-white/95 backdrop-blur-md px-2 py-1 rounded-lg border border-black/5">
                                                <span className="text-[9px] font-black text-black">#{i+1}</span>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}

                        {/* 5. SITE SETTINGS TAB */}
                        {activeTab === 'settings' && (
                            <div className="space-y-8">
                                <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-black/5 pb-6">
                                    <div>
                                        <h3 className="text-2xl md:text-3xl font-headline font-black uppercase tracking-tighter">Site Settings & Assets<OrangeDot /></h3>
                                        <p className="text-xs text-muted-foreground mt-1">Manage brand logo and storefront assets.</p>
                                    </div>
                                    <div className="flex items-center gap-3">
                                        {saveMessage && (
                                            <motion.span 
                                                initial={{ opacity: 0, y: 5 }}
                                                animate={{ opacity: 1, y: 0 }}
                                                className={`${saveMessage.includes('Error') ? 'text-red-500' : 'text-green-600'} font-bold uppercase text-[10px] tracking-widest`}
                                            >
                                                {saveMessage}
                                            </motion.span>
                                        )}
                                        <button
                                            onClick={saveSettings}
                                            disabled={isSavingSettings}
                                            className="px-6 py-2.5 rounded-xl bg-black hover:bg-primary-accent text-white font-black text-[10px] uppercase tracking-widest transition-all shadow-md cursor-pointer disabled:opacity-50"
                                        >
                                            {isSavingSettings ? 'Saving...' : 'Save Settings'}
                                        </button>
                                    </div>
                                </div>

                                <div className="grid md:grid-cols-2 gap-8">
                                    <div className="bg-surface-low p-6 md:p-8 rounded-3xl border border-black/5 space-y-6">
                                        <div>
                                            <h4 className="font-headline font-black uppercase text-sm tracking-tight">Store Logo Asset</h4>
                                            <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground mt-0.5">Recommended: PNG with transparent background.</p>
                                        </div>

                                        <div className="relative aspect-video bg-white border border-black/5 rounded-2xl overflow-hidden group flex items-center justify-center p-6 shadow-xs">
                                            {logoReady ? <Logo customSrc={logoUrl} size="lg" mode="mart" /> : <div style={{ height: '70px', width: 'auto' }} />}
                                            <label className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center cursor-pointer text-white text-center p-4">
                                                <Upload size={22} className="mb-1 text-primary-accent" />
                                                <span className="text-[10px] font-black uppercase tracking-widest">Update Logo Asset</span>
                                                <input type="file" className="hidden" accept="image/*" onChange={handleLogoUpload} />
                                            </label>
                                        </div>

                                        <label className="flex items-center justify-center gap-2 w-full py-3 bg-white hover:bg-neutral-50 border border-black/10 rounded-xl text-xs font-headline font-bold uppercase tracking-wider text-black cursor-pointer transition-colors shadow-xs">
                                            <Upload size={14} />
                                            <span>Upload Logo from Device</span>
                                            <input type="file" className="hidden" accept="image/*" onChange={handleLogoUpload} />
                                        </label>
                                    </div>

                                    <div className="bg-surface-low p-6 md:p-8 rounded-3xl border border-black/5 space-y-4 flex flex-col justify-between">
                                        <div>
                                            <h4 className="font-headline font-black uppercase text-sm tracking-tight">Quick Navigation</h4>
                                            <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground mt-0.5">Jump directly to specialized control panels.</p>
                                        </div>

                                        <div className="space-y-3">
                                            <button
                                                type="button"
                                                onClick={() => setActiveTab('hero')}
                                                className="w-full p-4 bg-white hover:bg-neutral-50 border border-black/5 rounded-2xl flex items-center justify-between text-left transition-colors cursor-pointer"
                                            >
                                                <div>
                                                    <span className="text-xs font-headline font-bold uppercase text-black block">Hero Image & Adaptive Gradient</span>
                                                    <span className="text-[10px] text-muted-foreground">Upload and preview custom hero images</span>
                                                </div>
                                                <ChevronRight size={16} className="text-muted-foreground" />
                                            </button>

                                            <button
                                                type="button"
                                                onClick={() => setActiveTab('independence')}
                                                className="w-full p-4 bg-white hover:bg-neutral-50 border border-black/5 rounded-2xl flex items-center justify-between text-left transition-colors cursor-pointer"
                                            >
                                                <div>
                                                    <span className="text-xs font-headline font-bold uppercase text-black block">Wear Your Independence Drop</span>
                                                    <span className="text-[10px] text-muted-foreground">Manage promo drop images, prices & names</span>
                                                </div>
                                                <ChevronRight size={16} className="text-muted-foreground" />
                                            </button>
                                        </div>

                                        <p className="text-[10px] text-muted-foreground">
                                            All uploaded assets are cached locally and synchronized with Supabase database & storage when connected.
                                        </p>
                                    </div>
                                </div>
                            </div>
                        )}

                        </div>
                    </motion.div>
                </motion.div>
            )}
        </AnimatePresence>
    );
};

function getSeasonalCategories(): string[] {
  const month = new Date().getMonth() + 1; // 1=Jan ... 12=Dec

  // Zambian climate:
  // Sep–Oct: Hot dry pre-summer → lightweight, breathable, summer wear
  // Nov–Mar: Hot rainy season → summer, tops, light layers, casual
  // Apr–May: Transition/cool-down → light jackets, chinos, smart casual
  // Jun–Aug: Cool dry winter → winter, hoodies, warm layers

  if (month >= 9 && month <= 10) {
    // Hot dry pre-summer
    return ['Summer', 'Tops', 'Bottoms', 'Footwear', 'Accessories'];
  } else if (month >= 11 || month <= 3) {
    // Hot rainy summer season
    return ['Summer', 'Tops', 'Bottoms', 'Dresses', 'Accessories', 'Footwear', 'Back to School'];
  } else if (month >= 4 && month <= 5) {
    // Transition / cool-down
    return ['Bottoms', 'Tops', 'Accessories', 'Footwear', 'Smart Casual'];
  } else {
    // Jun–Aug cool dry winter
    return ['Winter', 'Hoodies', 'Tops', 'Bottoms', 'Accessories'];
  }
}

function getWeeklyProduct(products: ProductProps[]): ProductProps | null {
  if (!products || products.length === 0) return null;

  const seasonalCategories = getSeasonalCategories();

  // Filter to active products that match the current season
  const seasonal = products.filter(
    p => p.is_active !== false && seasonalCategories.includes(p.category)
  );

  // Fallback: if no seasonal products exist, use all active products
  const pool = seasonal.length > 0 ? seasonal : products.filter(p => p.is_active !== false);

  if (pool.length === 0) return null;

  // Deterministic weekly pick: resets every Monday
  const now = new Date();
  // Get the most recent Monday (start of current ISO week)
  const day = now.getUTCDay(); // 0=Sun, 1=Mon...
  const diffToMonday = (day === 0 ? -6 : 1 - day);
  const monday = new Date(now);
  monday.setUTCDate(now.getUTCDate() + diffToMonday);
  monday.setUTCHours(0, 0, 0, 0);
  const weekSeed = Math.floor(monday.getTime() / 1000); // seconds since epoch for this Monday

  const index = weekSeed % pool.length;
  return pool[Math.abs(index)];
}

export default function SanaMart() {
    const [loading, setLoading] = useState(true);
    const [scrolled, setScrolled] = useState(false);
    const [showHeader, setShowHeader] = useState(true);
    const lastScrollY = useRef(0);
    const [activeCatalogTab, setActiveCatalogTab] = useState('All');
    const [isCartOpen, setIsCartOpen] = useState(false);
    const [isWishlistOpen, setIsWishlistOpen] = useState(false);
    const [nameError, setNameError] = useState(false);
    const [isStaffEntranceOpen, setIsStaffEntranceOpen] = useState(false);
    const [isAuthenticated, setIsAuthenticated] = useState(false);
    const [productsLoading, setProductsLoading] = useState(true);
    const [enlargedImage, setEnlargedImage] = useState<{ src: string; title: string } | null>(null);

    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') {
                setEnlargedImage(null);
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, []);
    
    const handleCloseAdmin = () => {
        setIsStaffEntranceOpen(false);
        setIsAuthenticated(false);
        fetchProducts();
    };

    const [products, setProducts] = useState<ProductProps[]>([]);
    const [sectionsVisibility] = useState({
        winter: true,
        backToSchool: true,
        summer: true
    });
    const dbInitializedRef = useRef(false);

    const weeklyData = useMemo(() => {
        if (!products || products.length === 0) return null;

        const now = new Date();

        // ISO week number
        const d = new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
        const dayNum = d.getUTCDay() || 7;
        d.setUTCDate(d.getUTCDate() + 4 - dayNum);
        const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
        const weekNo = Math.ceil((((d.getTime() - yearStart.getTime()) / 86400000) + 1) / 7);
        const year = d.getUTCFullYear();

        // Days remaining until next Monday
        const dayOfWeek = now.getDay();
        const daysRemaining = dayOfWeek === 0 ? 1 : dayOfWeek === 1 ? 7 : 9 - dayOfWeek;

        // Use seasonal picker
        const product = getWeeklyProduct(products);

        return {
            product: product || DEFAULT_FEATURED_PRODUCT,
            weekNo,
            year,
            daysRemaining
        };
    }, [products]);

    // Generic preview param ?preview=<section_key> (e.g. ?preview=christmas, ?preview=independence)
    const urlParams = typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null;
    const previewParam = urlParams?.get('preview');
    const previewIndependenceParam = urlParams?.get('previewIndependence') === '1';
    const previewKey: SeasonalSectionKey | null = (
        previewParam && SEASONAL_SECTION_KEYS.includes(previewParam as SeasonalSectionKey)
            ? (previewParam as SeasonalSectionKey)
            : (previewIndependenceParam ? 'independence' : null)
    );

    const [heroImageUrl, setHeroImageUrl] = useState<string>(() => {
        return typeof window !== 'undefined' ? localStorage.getItem('sana_mart_hero_image') || '' : '';
    });

    // Calendar Quote modal item
    const [calendarQuoteItem, setCalendarQuoteItem] = useState<{ id?: string; title: string; category?: string; image?: string; description?: string } | null>(null);

    // Seasonal Flags (default all 7 hidden)
    const [seasonalFlags, setSeasonalFlags] = useState<Record<SeasonalSectionKey, boolean>>(() => {
        if (typeof window !== 'undefined') {
            try {
                const raw = localStorage.getItem('sana_seasonal_flags');
                if (raw) return JSON.parse(raw);
            } catch {}
        }
        return DEFAULT_SEASONAL_FLAGS;
    });

    // Seasonal Content for all 7 sections
    const [seasonalContent, setSeasonalContent] = useState<Record<SeasonalSectionKey, SeasonalSectionContent>>(() => {
        const initial: Record<SeasonalSectionKey, SeasonalSectionContent> = {} as any;
        SEASONAL_SECTION_KEYS.forEach(k => {
            let loaded: SeasonalSectionContent | null = null;
            if (typeof window !== 'undefined') {
                try {
                    const raw = localStorage.getItem(`sana_seasonal_content_${k}`);
                    if (raw) loaded = JSON.parse(raw);
                } catch {}
            }
            // Migration source for independence items from localStorage
            if (!loaded && k === 'independence' && typeof window !== 'undefined') {
                const rawIndep = localStorage.getItem(INDEPENDENCE_STORAGE_KEY);
                if (rawIndep) {
                    try {
                        const parsed = JSON.parse(rawIndep);
                        if (Array.isArray(parsed) && parsed.length > 0) {
                            loaded = {
                                ...SEASONAL_REGISTRY.independence.defaultContent,
                                items: parsed.map((item: any, idx: number) => ({
                                    id: item.id || `merch-${idx}`,
                                    title: item.title,
                                    description: item.subtitle,
                                    price: item.price || 'K250',
                                    image: item.image,
                                    category: 'Independence',
                                    badge: '24 Oct',
                                    badgeVariant: 'new'
                                }))
                            };
                        }
                    } catch {}
                }
            }
            initial[k] = loaded || JSON.parse(JSON.stringify(SEASONAL_REGISTRY[k].defaultContent));
        });
        return initial;
    });

    const isSectionVisible = useCallback((key: SeasonalSectionKey): boolean => {
        return Boolean(seasonalFlags[key] || previewKey === key);
    }, [seasonalFlags, previewKey]);

    const activeSeasonalKeys = useMemo(() => {
        return SEASONAL_SECTION_KEYS.filter(k => isSectionVisible(k));
    }, [isSectionVisible]);

    const isCampaignOrPreview = isSectionVisible('independence');

    const [independenceItems, setIndependenceItems] = useState<MerchItem[]>(() => {
        return seasonalContent.independence?.items?.map(it => ({
            id: it.id,
            title: it.title,
            subtitle: it.description,
            category: it.category || 'Independence',
            image: it.image,
            price: it.price || 'K250'
        })) || getSavedIndependenceItems();
    });

    const [promoOptionProduct, setPromoOptionProduct] = useState<ProductProps | null>(null);

    const handleUpdateHeroImage = async (url: string) => {
        setHeroImageUrl(url);
        try {
            localStorage.setItem('sana_mart_hero_image', url);
        } catch { /* storage quota */ }
    };

    const handleResetHeroImage = async () => {
        setHeroImageUrl('');
        try {
            localStorage.removeItem('sana_mart_hero_image');
        } catch { /* ignore */ }
    };

    const handleUpdateIndependenceItems = async (items: MerchItem[]) => {
        setIndependenceItems(items);
        setSeasonalContent(prev => ({
            ...prev,
            independence: {
                ...prev.independence,
                items: items.map(it => ({
                    id: it.id,
                    title: it.title,
                    description: it.subtitle,
                    price: it.price || 'K250',
                    image: it.image,
                    category: 'Independence',
                    badge: '24 Oct',
                    badgeVariant: 'new'
                }))
            }
        }));
        try {
            localStorage.setItem(INDEPENDENCE_STORAGE_KEY, JSON.stringify(items));
            localStorage.setItem('sana_seasonal_content_independence', JSON.stringify({
                ...seasonalContent.independence,
                items: items.map(it => ({
                    id: it.id,
                    title: it.title,
                    description: it.subtitle,
                    price: it.price || 'K250',
                    image: it.image,
                    category: 'Independence',
                    badge: '24 Oct',
                    badgeVariant: 'new'
                }))
            }));
            localStorage.removeItem('sana_mart_products_cache_v5');
            window.dispatchEvent(new CustomEvent('sana_mart_independence_updated'));
        } catch { /* ignore */ }
        fetchProducts();
    };

    const handleUpdateSeasonalData = async (
        updatedFlags: Record<SeasonalSectionKey, boolean>,
        updatedContents: Record<SeasonalSectionKey, SeasonalSectionContent>
    ) => {
        setSeasonalFlags(updatedFlags);
        setSeasonalContent(updatedContents);

        // Fallback localStorage cache
        try {
            localStorage.setItem('sana_seasonal_flags', JSON.stringify(updatedFlags));
            SEASONAL_SECTION_KEYS.forEach(k => {
                if (updatedContents[k]) {
                    localStorage.setItem(`sana_seasonal_content_${k}`, JSON.stringify(updatedContents[k]));
                }
            });
            if (updatedContents.independence?.items) {
                localStorage.setItem(INDEPENDENCE_STORAGE_KEY, JSON.stringify(updatedContents.independence.items.map((it, idx) => ({
                    id: it.id || `merch-${idx}`,
                    title: it.title,
                    subtitle: it.description,
                    category: it.category || 'Independence',
                    price: it.price || 'K250',
                    image: it.image
                }))));
                window.dispatchEvent(new CustomEvent('sana_mart_independence_updated'));
            }
            localStorage.removeItem('sana_mart_products_cache_v5');
        } catch {}

        // Supabase settings table upsert
        if (isSupabaseConfigured) {
            try {
                await supabase
                    .from('settings')
                    .upsert({ id: 'seasonal_flags', value: JSON.stringify(updatedFlags) }, { onConflict: 'id' });

                for (const k of SEASONAL_SECTION_KEYS) {
                    if (updatedContents[k]) {
                        await supabase
                            .from('settings')
                            .upsert({ id: `seasonal_content_${k}`, value: JSON.stringify(updatedContents[k]) }, { onConflict: 'id' });
                    }
                }
            } catch (dbErr) {
                console.warn('Unable to persist seasonal settings to Supabase:', dbErr);
            }
        }

        fetchProducts();
    };

    const categories = useMemo(() => {
        const seasonalTabs = activeSeasonalKeys.map(k => SEASONAL_REGISTRY[k].label);
        return ['All', ...seasonalTabs, 'Tops', 'Bottoms', 'Winter', 'Audio', 'Back to School', 'Summer', 'Sale'];
    }, [activeSeasonalKeys]);

    const indepSourceItems = (independenceItems && independenceItems.length > 0) ? independenceItems : DEFAULT_INDEPENDENCE_MERCH_ITEMS;

    const initialProducts: ProductProps[] = [
        ...(isCampaignOrPreview ? indepSourceItems.map((item, idx) => {
            const indepId = (item.id === 'merch-tee' || idx === 0) 
                ? 'p-indep-tee' 
                : (item.id === 'merch-cap' || idx === 1) 
                    ? 'p-indep-cap' 
                    : (item.id === 'merch-mug' || idx === 2) 
                        ? 'p-indep-mug' 
                        : (item.id.startsWith('p-indep-') ? item.id : `p-indep-${item.id || idx}`);

            const fallbackColours = idx === 0 ? ['Black', 'Forest Green', 'White'] : idx === 1 ? ['Forest Green', 'Black'] : idx === 2 ? ['Matte Black'] : ['Standard'];
            const fallbackSizes = idx === 0 ? ['S', 'M', 'L', 'XL', 'XXL'] : idx === 1 ? ['One Size'] : idx === 2 ? ['350ml'] : ['Standard'];
            const fallbackBadge = idx === 0 ? '24 Oct' : idx === 1 ? 'Limited' : idx === 2 ? 'Edition' : 'Drop';

            return {
                id: indepId,
                title: item.title,
                category: "Independence",
                image: item.image || (idx === 0 ? INDEPENDENCE_IMAGES.tee : idx === 1 ? INDEPENDENCE_IMAGES.cap : INDEPENDENCE_IMAGES.mug),
                description: item.subtitle,
                price: item.price || (idx === 0 ? 'K250' : idx === 1 ? 'K180' : 'K120'),
                delay: idx * 0.05,
                badge: fallbackBadge,
                badgeVariant: 'new' as const,
                colours: fallbackColours,
                sizes: fallbackSizes,
                isPromo: true,
                expiryDate: '2026-10-25'
            };
        }) : []),
        {
            id: 'p1',
            title: "Altitude Cargo Jeans",
            category: "Bottoms",
            image: "https://images.unsplash.com/photo-1542272604-787c3835535d?auto=format&fit=crop&w=400&q=70",
            delay: 0, badge: "New", badgeVariant: 'new',
            colours: ['Black', 'Navy', 'Brown'],
            sizes: ['XS', 'S', 'M', 'L', 'XL', 'XXL']
        },
        {
            id: 'p2',
            title: "Thermal Knit Beanie",
            category: "Winter",
            image: "https://images.unsplash.com/photo-1576871337632-b9aef4c17ab9?auto=format&fit=crop&w=400&q=70",
            delay: 0.05, badge: "Sale", badgeVariant: 'sale',
            colours: ['Grey', 'Black', 'Red'],
            sizes: ['One Size']
        },
        {
            id: 'p3',
            title: "Sherpa Liner Jacket",
            category: "Winter",
            image: "https://images.unsplash.com/photo-1591047139829-d91aecb6caea?auto=format&fit=crop&w=400&q=70",
            delay: 0.1, badge: "Winter", badgeVariant: 'primary',
            colours: ['Beige', 'Black'],
            sizes: ['M', 'L', 'XL']
        },
        {
            id: 'p4',
            title: "Fleece Pullover Hoodie",
            category: "Winter",
            image: "https://images.unsplash.com/photo-1556821840-3a63f15732ce?auto=format&fit=crop&w=400&q=70",
            delay: 0.15, badge: "New", badgeVariant: 'new',
            colours: ['Grey', 'Black', 'Navy'],
            sizes: ['S', 'M', 'L', 'XL', 'XXL']
        },
        {
            id: 'p5',
            title: "OKIYO Ladies Tee",
            category: "Tops",
            image: "https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=400&q=70",
            delay: 0.2, badge: "Organic",
            colours: ['White', 'Black', 'Pink'],
            sizes: ['XS', 'S', 'M', 'L']
        },
        {
            id: 'p6',
            title: "Sonic H1 Over-Ear",
            category: "Audio",
            image: "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=400&q=70",
            delay: 0.25, badge: "Hot", badgeVariant: 'sale',
            colours: ['Black', 'Silver'],
            sizes: ['Standard']
        },
        {
            id: 'p7',
            title: "Classic School Backpack",
            category: "Back to School",
            image: "https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&w=400&q=70",
            delay: 0, badge: "New", badgeVariant: 'new',
            colours: ['Black', 'Navy', 'Grey'],
            sizes: ['One Size']
        },
        {
            id: 'p8',
            title: "Student Slim Chinos",
            category: "Back to School",
            image: "https://images.unsplash.com/photo-1473966968600-fa801b869a1a?auto=format&fit=crop&w=400&q=70",
            delay: 0.05,
            colours: ['Beige', 'Navy', 'Black'],
            sizes: ['XS', 'S', 'M', 'L', 'XL']
        },
        {
            id: 'p9',
            title: "Essential White Shirt",
            category: "Back to School",
            image: "https://images.unsplash.com/photo-1598033129183-c4f50c736f10?auto=format&fit=crop&w=400&q=70",
            delay: 0.1,
            colours: ['White', 'Light Blue'],
            sizes: ['XS', 'S', 'M', 'L', 'XL', 'XXL']
        },
        {
            id: 'p10',
            title: "Sport Running Shorts",
            category: "Summer",
            image: "https://images.unsplash.com/photo-1565084888279-aca607ecce0c?auto=format&fit=crop&w=400&q=70",
            delay: 0, badge: "Coming Soon", badgeVariant: 'primary',
            colours: ['Black', 'Navy', 'Red'],
            sizes: ['S', 'M', 'L', 'XL']
        },
        {
            id: 'p11',
            title: "Linen Casual Shirt",
            category: "Summer",
            image: "https://images.unsplash.com/photo-1596755094514-f87e34085b2c?auto=format&fit=crop&w=400&q=70",
            delay: 0.05, badge: "Coming Soon", badgeVariant: 'primary',
            colours: ['White', 'Beige', 'Blue'],
            sizes: ['S', 'M', 'L', 'XL']
        },
        {
            id: 'p12',
            title: "Altitude Slim Denim",
            category: "Bottoms",
            image: "https://images.unsplash.com/photo-1541099649105-f69ad21f3246?auto=format&fit=crop&w=400&q=70",
            delay: 0.1,
            colours: ['Blue', 'Black'],
            sizes: ['S', 'M', 'L', 'XL']
        },
    ];

    // Cart & Wishlist System
    const [shopperName, setShopperName] = useState(() => localStorage.getItem('sana_shopper_name') || '');
    const [isShopperNameModalOpen, setIsShopperNameModalOpen] = useState(false);
    const [cart, setCart] = useState<CartItem[]>([]);
    const [wishlist, setWishlist] = useState<string[]>([]);

    const [logoUrl, setLogoUrl] = useState<string>(() => {
        return localStorage.getItem('sana_mart_logo') || '';
    });
    const [logoFile, setLogoFile] = useState<File | null>(null);
    const [mediaLogoUrl, setMediaLogoUrl] = useState<string>('');
    const [logoReady, setLogoReady] = useState(false);
    const [mediaLogoReady, setMediaLogoReady] = useState(false);
    const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
    const [isSavingSettings, setIsSavingSettings] = useState(false);
    const [saveMessage, setSaveMessage] = useState('');

    useEffect(() => {
        const loadSettings = async () => {
            try {
                // Clear any legacy media logo from localStorage so remote Supabase Storage URL takes full precedence
                localStorage.removeItem('sana_media_logo');

                const cachedMartLogo = localStorage.getItem('sana_mart_logo');
                if (cachedMartLogo) setLogoUrl(cachedMartLogo);

                if (isSupabaseConfigured) {
                    try {
                        const { data } = await supabase
                            .from('settings')
                            .select('value')
                            .eq('id', 'sana_mart_logo')
                            .maybeSingle();
                        if (data?.value) {
                            setLogoUrl(data.value);
                            localStorage.setItem('sana_mart_logo', data.value);
                        }
                    } catch (e) {
                        console.warn('Unable to load mart logo from remote settings:', e);
                    }

                    try {
                        const { data: mediaLogo } = await supabase
                            .from('settings')
                            .select('value')
                            .eq('id', 'sana_media_logo')
                            .maybeSingle();
                        if (mediaLogo?.value) {
                            setMediaLogoUrl(mediaLogo.value.trim());
                        }
                    } catch (e) {
                        console.warn('Unable to load media logo from remote settings:', e);
                    }

                    // Load seasonal flags and content from Supabase
                    try {
                        const seasonalKeysToFetch = ['seasonal_flags', ...SEASONAL_SECTION_KEYS.map(k => `seasonal_content_${k}`)];
                        const { data: seasonalRows } = await supabase
                            .from('settings')
                            .select('id, value')
                            .in('id', seasonalKeysToFetch);

                        if (seasonalRows && seasonalRows.length > 0) {
                            seasonalRows.forEach(row => {
                                if (row.id === 'seasonal_flags' && row.value) {
                                    try {
                                        const parsedFlags = JSON.parse(row.value);
                                        setSeasonalFlags(parsedFlags);
                                        localStorage.setItem('sana_seasonal_flags', row.value);
                                    } catch {}
                                } else if (row.id.startsWith('seasonal_content_') && row.value) {
                                    const key = row.id.replace('seasonal_content_', '') as SeasonalSectionKey;
                                    try {
                                        const parsedContent = JSON.parse(row.value);
                                        setSeasonalContent(prev => ({ ...prev, [key]: parsedContent }));
                                        localStorage.setItem(`sana_seasonal_content_${key}`, row.value);
                                    } catch {}
                                }
                            });
                        }
                    } catch (e) {
                        console.warn('Unable to load seasonal settings from Supabase:', e);
                    }
                }
            } catch (e) {
                console.warn('Settings load error:', e);
            } finally {
                setLogoReady(true);
                setMediaLogoReady(true);
                if (sessionStorage.getItem('sana_mart_loaded')) { setLoading(false); return; }
                setTimeout(() => {
                    setLoading(false);
                    sessionStorage.setItem('sana_mart_loaded', 'true');
                }, 1800);
            }
        };
        loadSettings();

        // Realtime subscription for Supabase settings changes
        if (isSupabaseConfigured) {
            const channelId = `settings_${Math.random().toString(36).substring(2, 9)}`;
            const settingsChannel = supabase
                .channel(channelId)
                .on('postgres_changes', { event: '*', schema: 'public', table: 'settings' }, (payload) => {
                    const row = (payload.new || {}) as { id?: string; value?: string };
                    if (!row.id || !row.value) return;

                    if (row.id === 'seasonal_flags') {
                        try {
                            const parsedFlags = JSON.parse(row.value);
                            setSeasonalFlags(parsedFlags);
                            localStorage.setItem('sana_seasonal_flags', row.value);
                        } catch {}
                    } else if (row.id.startsWith('seasonal_content_')) {
                        const key = row.id.replace('seasonal_content_', '') as SeasonalSectionKey;
                        try {
                            const parsedContent = JSON.parse(row.value);
                            setSeasonalContent(prev => ({ ...prev, [key]: parsedContent }));
                            localStorage.setItem(`sana_seasonal_content_${key}`, row.value);
                        } catch {}
                    } else if (row.id === 'sana_mart_logo') {
                        setLogoUrl(row.value);
                        localStorage.setItem('sana_mart_logo', row.value);
                    }
                })
                .subscribe();

            return () => {
                supabase.removeChannel(settingsChannel);
            };
        }
    }, []);

    const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            setLogoFile(file);
            try {
                const reader = new FileReader();
                reader.onload = () => {
                    const res = reader.result as string;
                    setLogoUrl(res);
                    setHasUnsavedChanges(true);
                };
                reader.readAsDataURL(file);
            } catch {
                setLogoUrl(URL.createObjectURL(file));
                setHasUnsavedChanges(true);
            }
        }
    };

    const saveSettings = async () => {
        setIsSavingSettings(true);
        try {
            let logoUrlToSave = logoUrl;

            if (logoFile) {
                const base64 = await new Promise<string>((resolve, reject) => {
                    const reader = new FileReader();
                    reader.onload = () => resolve(reader.result as string);
                    reader.onerror = reject;
                    reader.readAsDataURL(logoFile);
                });
                logoUrlToSave = base64;
                setLogoUrl(base64);
                localStorage.setItem('sana_mart_logo', base64);
                setLogoFile(null);

                if (isSupabaseConfigured) {
                    try {
                        const { data: uploadData, error: uploadError } = await supabase.storage
                            .from('logos')
                            .upload('sana-mart-logo.png', logoFile, { upsert: true });

                        if (!uploadError) {
                            const { data: urlData } = supabase.storage
                                .from('logos')
                                .getPublicUrl('sana-mart-logo.png');

                            if (urlData?.publicUrl) {
                                logoUrlToSave = urlData.publicUrl;
                                setLogoUrl(urlData.publicUrl);
                                localStorage.setItem('sana_mart_logo', urlData.publicUrl);
                            }
                        }
                    } catch (storageErr) {
                        console.warn('Remote storage upload unavailable, saved locally:', storageErr);
                    }
                }
            } else if (logoUrlToSave) {
                localStorage.setItem('sana_mart_logo', logoUrlToSave);
            }

            if (isSupabaseConfigured && logoUrlToSave) {
                try {
                    const { error } = await supabase
                        .from('settings')
                        .upsert({ id: 'sana_mart_logo', value: logoUrlToSave }, { onConflict: 'id' });
                    if (error) console.warn('Remote database settings update error:', error);
                } catch (dbErr) {
                    console.warn('Remote database unavailable, saved locally:', dbErr);
                }
            }
            
            setHasUnsavedChanges(false);
            setSaveMessage('Saved ✓');
            setTimeout(() => setSaveMessage(''), 2000);
        } catch (err: any) {
            console.warn('Fallback saving settings locally:', err);
            if (logoUrl) {
                localStorage.setItem('sana_mart_logo', logoUrl);
                setHasUnsavedChanges(false);
                setSaveMessage('Saved ✓');
                setTimeout(() => setSaveMessage(''), 2000);
            } else {
                setSaveMessage('Saved ✓');
                setTimeout(() => setSaveMessage(''), 2000);
            }
        } finally {
            setIsSavingSettings(false);
        }
    };

    // Fetch personal shopper data from Supabase
    const fetchShopperData = useCallback(async () => {
        if (!shopperName.trim()) return;

        // Get Cart
        const { data: cartData, error: cartError } = await supabase
            .from('cart_items')
            .select('id, product_id, colour, size')
            .eq('shopper_name', shopperName);
        
        if (cartError) console.error('Cart fetch error:', cartError);

        if (cartData) {
            setCart(cartData.map(item => {
                const product = products.find(p => p.id === item.product_id);
                return {
                    cartId: item.id,
                    id: item.product_id,
                    title: product?.title || 'Product',
                    category: product?.category || '',
                    image: product?.image || '',
                    colour: item.colour || 'Standard',
                    size: item.size || 'Standard'
                };
            }));
        }

        // Get Wishlist
        const { data: wishlistData } = await supabase
            .from('wishlist_items')
            .select('product_id')
            .eq('shopper_name', shopperName);
        
        if (wishlistData) {
            setWishlist(wishlistData.map(w => w.product_id));
        }
    }, [shopperName, products]);

    useEffect(() => {
        if (shopperName) {
            fetchShopperData();

            // Real-time for cart
            const cartChannelId = `cart_${shopperName}_${Math.random().toString(36).substring(2, 7)}`;
            const cartChannel = supabase
                .channel(cartChannelId)
                .on('postgres_changes', { event: '*', schema: 'public', table: 'cart_items', filter: `shopper_name=eq.${shopperName}` }, fetchShopperData)
                .subscribe();

            // Real-time for wishlist
            const wishChannelId = `wishlist_${shopperName}_${Math.random().toString(36).substring(2, 7)}`;
            const wishChannel = supabase
                .channel(wishChannelId)
                .on('postgres_changes', { event: '*', schema: 'public', table: 'wishlist_items', filter: `shopper_name=eq.${shopperName}` }, fetchShopperData)
                .subscribe();

            return () => {
                supabase.removeChannel(cartChannel);
                supabase.removeChannel(wishChannel);
            };
        }
    }, [shopperName, fetchShopperData]);

    const handleSaveShopperName = (name: string) => {
        localStorage.setItem('sana_shopper_name', name);
        setShopperName(name);
        setIsShopperNameModalOpen(false);
    };

    const addToCart = async (item: Omit<CartItem, 'cartId'>) => {
        // SAFEGUARD: Never send seasonal promo items (IDs starting with p-indep- or p-seasonal-) to Supabase
        if (item.id.startsWith('p-indep-') || item.id.startsWith('p-seasonal-') || item.id.includes('indep')) {
            const product = products.find(p => p.id === item.id);
            if (product) {
                if (product.isQuoteBased) {
                    setCalendarQuoteItem(product);
                    return;
                }
                const hasOptions = (product.colours && product.colours.length > 1) || (product.sizes && product.sizes.length > 1);
                if (hasOptions) {
                    setPromoOptionProduct(product);
                    return;
                }
                const url = buildPromoWhatsAppUrl(product, {
                    colour: item.colour,
                    size: item.size,
                    quantity: 1
                });
                window.open(url, '_blank');
                return;
            }
        }

        if (!shopperName) {
            setIsShopperNameModalOpen(true);
            return;
        }

        const { data, error } = await supabase
            .from('cart_items')
            .insert([{
                shopper_name: shopperName,
                product_id: item.id,
                colour: item.colour,
                size: item.size
            }])
            .select()
            .single();

        if (error) {
            console.error('Error adding to cart:', error);
            alert('Could not add to bag: ' + error.message);
            return;
        }

        if (data) {
            setCart(prev => [...prev, {
                cartId: data.id,
                id: item.id,
                title: item.title,
                category: '',
                image: item.image,
                colour: item.colour,
                size: item.size
            }]);
            setIsCartOpen(true);
        }
    };

    const removeFromCart = async (cartId: string) => {
        const { error } = await supabase
            .from('cart_items')
            .delete()
            .eq('id', cartId);

        if (error) console.error('Error removing from cart:', error);
        setCart(prev => prev.filter(item => item.cartId !== cartId));
    };

    const toggleWishlist = async (productId: string) => {
        if (!shopperName) {
            setIsShopperNameModalOpen(true);
            return;
        }

        const isCurrentlyInWishlist = wishlist.includes(productId);

        // Optimistic update
        if (isCurrentlyInWishlist) {
            setWishlist(prev => prev.filter(id => id !== productId));
            if (!productId.startsWith('p-indep-') && !productId.startsWith('p-seasonal-') && isSupabaseConfigured) {
                await supabase
                    .from('wishlist_items')
                    .delete()
                    .match({ shopper_name: shopperName, product_id: productId });
            }
        } else {
            setWishlist(prev => [...prev, productId]);
            if (!productId.startsWith('p-indep-') && !productId.startsWith('p-seasonal-') && isSupabaseConfigured) {
                await supabase
                    .from('wishlist_items')
                    .insert([{ shopper_name: shopperName, product_id: productId }]);
            }
        }
    };

    const fetchProducts = useCallback(async (overrideIndepItems?: MerchItem[]) => {
        const isSeasonalItem = (p: ProductProps) => {
            if (p.category === 'Independence' || p.id?.startsWith('p-indep-') || p.title?.toLowerCase().includes('independence')) {
                return { isSeasonal: true, key: 'independence' as SeasonalSectionKey };
            }
            for (const k of SEASONAL_SECTION_KEYS) {
                const cfg = SEASONAL_REGISTRY[k];
                if (p.category === cfg.label || p.id?.startsWith(`p-seasonal-${k}-`) || p.seasonalKey === k) {
                    return { isSeasonal: true, key: k };
                }
            }
            return { isSeasonal: false, key: null };
        };

        const normalizeProductImage = (image?: string): string => {
            if (!image || typeof image !== 'string' || !image.trim()) return '/logo.png';
            return image.trim();
        };

        const sanitizeCampaignProducts = (items: ProductProps[]) => {
            const normalized = items.map(p => ({
                ...p,
                image: normalizeProductImage(p.image)
            }));
            // Strictly exclude any seasonal product whose section is not currently visible
            return normalized.filter(p => {
                const check = isSeasonalItem(p);
                if (check.isSeasonal) {
                    return isSectionVisible(check.key!);
                }
                return true;
            });
        };

        const synthesizedSeasonalProducts: ProductProps[] = [];

        activeSeasonalKeys.forEach((key) => {
            const cfg = SEASONAL_REGISTRY[key];
            const content = seasonalContent[key] || cfg.defaultContent;
            const items = content.items || [];

            if (key === 'independence') {
                const sourceItems = overrideIndepItems && overrideIndepItems.length > 0
                    ? overrideIndepItems.map(it => ({
                        id: it.id,
                        title: it.title,
                        description: it.subtitle,
                        price: it.price || 'K250',
                        image: it.image
                    }))
                    : items;

                sourceItems.forEach((item, idx) => {
                    const indepId = (item.id === 'merch-tee' || idx === 0) 
                        ? 'p-indep-tee' 
                        : (item.id === 'merch-cap' || idx === 1) 
                            ? 'p-indep-cap' 
                            : (item.id === 'merch-mug' || idx === 2) 
                                ? 'p-indep-mug' 
                                : (item.id?.startsWith('p-indep-') ? item.id : `p-indep-${item.id || idx}`);

                    const fallbackColours = idx === 0 ? ['Black', 'Forest Green', 'White'] : idx === 1 ? ['Forest Green', 'Black'] : idx === 2 ? ['Matte Black'] : ['Standard'];
                    const fallbackSizes = idx === 0 ? ['S', 'M', 'L', 'XL', 'XXL'] : idx === 1 ? ['One Size'] : idx === 2 ? ['350ml'] : ['Standard'];
                    const fallbackBadge = idx === 0 ? '24 Oct' : idx === 1 ? 'Limited' : idx === 2 ? 'Edition' : 'Drop';

                    synthesizedSeasonalProducts.push({
                        id: indepId,
                        title: item.title,
                        category: "Independence",
                        image: item.image || (idx === 0 ? INDEPENDENCE_IMAGES.tee : idx === 1 ? INDEPENDENCE_IMAGES.cap : INDEPENDENCE_IMAGES.mug),
                        description: item.description,
                        price: item.price || (idx === 0 ? 'K250' : idx === 1 ? 'K180' : 'K120'),
                        delay: idx * 0.05,
                        badge: item.badge || fallbackBadge,
                        badgeVariant: item.badgeVariant || ('new' as const),
                        colours: fallbackColours,
                        sizes: fallbackSizes,
                        isPromo: true,
                        seasonalKey: 'independence'
                    });
                });
            } else {
                items.forEach((item, idx) => {
                    synthesizedSeasonalProducts.push({
                        id: item.id?.startsWith('p-seasonal-') ? item.id : `p-seasonal-${key}-${idx}`,
                        title: item.title,
                        category: cfg.label,
                        image: item.image,
                        description: item.description,
                        price: item.price,
                        wasPrice: item.wasPrice,
                        delay: idx * 0.05,
                        badge: item.badge,
                        badgeVariant: item.badgeVariant || (item.wasPrice ? 'sale' : 'primary'),
                        colours: item.colours || [],
                        sizes: item.sizes || [],
                        isPromo: true,
                        isQuoteBased: cfg.isQuoteBased,
                        seasonalKey: key
                    });
                });
            }
        });

        const currentInitialProducts: ProductProps[] = [
            ...synthesizedSeasonalProducts,
            ...initialProducts.filter(p => !isSeasonalItem(p).isSeasonal)
        ];

        let localCustom: ProductProps[] = [];
        try {
            const raw = localStorage.getItem('sana_mart_custom_products');
            if (raw) {
                const parsed = JSON.parse(raw);
                if (Array.isArray(parsed)) localCustom = parsed;
            }
        } catch { /* ignore */ }

        if (!isSupabaseConfigured) {
            const existingIds = new Set(currentInitialProducts.map(p => p.id));
            const additionalLocal = localCustom.filter(c => !existingIds.has(c.id));
            const mergedInitial = currentInitialProducts.map(p => {
                const localMatch = localCustom.find(c => c.id === p.id || (c.title && p.title && c.title.toLowerCase().trim() === p.title.toLowerCase().trim()));
                return localMatch ? { ...p, ...localMatch } : p;
            });
            setProducts(sanitizeCampaignProducts([...mergedInitial, ...additionalLocal]));
            setProductsLoading(false);
            return;
        }

        const PRODUCTS_CACHE_KEY = 'sana_mart_products_cache_v5';
        const PRODUCTS_CACHE_TTL = 5 * 60 * 1000;

        try {
            const cached = localStorage.getItem(PRODUCTS_CACHE_KEY);
            if (cached) {
                const { data: cachedData, timestamp } = JSON.parse(cached);
                if (Date.now() - timestamp < PRODUCTS_CACHE_TTL && cachedData?.length > 0) {
                    const mergedCached = cachedData.map((p: ProductProps) => {
                        const localMatch = localCustom.find(c => c.id === p.id || (c.title && p.title && c.title.toLowerCase().trim() === p.title.toLowerCase().trim()));
                        return localMatch ? { ...p, ...localMatch } : p;
                    });
                    const cleaned = sanitizeCampaignProducts(mergedCached.map((p: ProductProps) => ({
                        ...p,
                        badge: p.badge ? p.badge.replace(/🇿🇲\s*/g, '') : undefined
                    })));
                    setProducts(cleaned);
                    setProductsLoading(false);
                }
            }
        } catch { /* ignore */ }

        try {
            const { data, error } = await supabase
                .from('products')
                .select('*')
                .eq('is_active', true)
                .order('sort_order', { ascending: true });

            if (error) throw error;

            const rawMapped = (data || []).map(p => ({
                id: p.id,
                title: p.title,
                category: p.category,
                image: p.image,
                description: p.description,
                price: p.price,
                badge: p.badge ? p.badge.replace(/🇿🇲\s*/g, '') : undefined,
                badgeVariant: p.badge_variant,
                colours: p.colours || [],
                sizes: p.sizes || [],
                is_active: p.is_active,
                sort_order: p.sort_order,
                delay: 0
            }));

            // Merge local custom products & edits from Site Control
            const mergedDbProducts = rawMapped.map(dbProd => {
                const localMatch = localCustom.find(c => c.id === dbProd.id || (c.title && dbProd.title && c.title.toLowerCase().trim() === dbProd.title.toLowerCase().trim()));
                return localMatch ? { ...dbProd, ...localMatch } : dbProd;
            });

            const existingIds = new Set(mergedDbProducts.map(p => p.id));
            const newLocalProducts = localCustom.filter(c => !existingIds.has(c.id));

            const existingTitles = new Set([...mergedDbProducts, ...newLocalProducts].map(p => p.title.toLowerCase().trim()));
            const missingInitial = currentInitialProducts
                .filter(p => !existingTitles.has(p.title.toLowerCase().trim()))
                .map(p => {
                    const localMatch = localCustom.find(c => c.id === p.id || (c.title && p.title && c.title.toLowerCase().trim() === p.title.toLowerCase().trim()));
                    return localMatch ? { ...p, ...localMatch } : p;
                });
            const mappedData = sanitizeCampaignProducts([...missingInitial, ...mergedDbProducts, ...newLocalProducts]);

            if (mappedData.length > 0) {
                setProducts(mappedData);
                dbInitializedRef.current = true;
                setProductsLoading(false);
                try {
                    localStorage.setItem(PRODUCTS_CACHE_KEY, JSON.stringify({
                        data: mappedData,
                        timestamp: Date.now()
                    }));
                } catch { /* ignore */ }
            } else if (!dbInitializedRef.current) {
                // Seed database if empty (safeguard: never seed seasonal items)
                const nonSeasonalSeed = currentInitialProducts.filter(
                    p => !p.id.startsWith('p-indep-') && !p.id.startsWith('p-seasonal-')
                );
                const { error: seedError } = await supabase
                    .from('products')
                    .insert(nonSeasonalSeed.map((p, index) => ({
                        title: p.title,
                        category: p.category,
                        image: p.image,
                        badge: p.badge,
                        badge_variant: p.badgeVariant,
                        colours: p.colours,
                        sizes: p.sizes,
                        sort_order: index,
                        is_active: true
                    })));
                
                if (!seedError) {
                    const { data: freshData } = await supabase
                        .from('products')
                        .select('*')
                        .eq('is_active', true)
                        .order('sort_order', { ascending: true });
                    
                    if (freshData) {
                        setProducts(freshData.map(p => ({
                            id: p.id,
                            title: p.title,
                            category: p.category,
                            image: p.image,
                            badge: p.badge,
                            badgeVariant: p.badge_variant,
                            colours: p.colours || [],
                            sizes: p.sizes || [],
                            is_active: p.is_active,
                            sort_order: p.sort_order,
                            delay: 0
                        })));
                    }
                }
                dbInitializedRef.current = true;
                setProductsLoading(false);
            }
        } catch (err) {
            console.warn('Notice: Remote products fetch failed, using built-in catalog:', err);
            const mergedInitial = currentInitialProducts.map(p => {
                const localMatch = localCustom.find(c => c.id === p.id || (c.title && p.title && c.title.toLowerCase().trim() === p.title.toLowerCase().trim()));
                return localMatch ? { ...p, ...localMatch } : p;
            });
            setProducts(sanitizeCampaignProducts(mergedInitial));
            setProductsLoading(false);
        }
    }, [activeSeasonalKeys, seasonalContent, isSectionVisible]);

    useEffect(() => {
        fetchProducts();
    }, [fetchProducts]);

    useEffect(() => {
        if (!isSupabaseConfigured) return;

        // Real-time products subscription with unique channel name to prevent collision
        const channelId = `store_products_${Math.random().toString(36).substring(2, 9)}`;
        const productsChannel = supabase
            .channel(channelId)
            .on('postgres_changes', { event: '*', schema: 'public', table: 'products' }, async () => {
                fetchProducts();
            })
            .subscribe();

        return () => {
            supabase.removeChannel(productsChannel);
        };
    }, [fetchProducts]);



    useEffect(() => {
      let ticking = false;
      const handleScroll = () => {
        if (!ticking) {
          requestAnimationFrame(() => {
            const currentScrollY = window.scrollY;
            setScrolled(currentScrollY > 20);
            
            if (currentScrollY < 10) {
              setShowHeader(true);
            } else if (currentScrollY > lastScrollY.current) {
              setShowHeader(false); // scrolling down
            } else {
              setShowHeader(true); // scrolling up
            }
            lastScrollY.current = currentScrollY;
            ticking = false;
          });
          ticking = true;
        }
      };
      window.addEventListener('scroll', handleScroll, { passive: true });
      return () => window.removeEventListener('scroll', handleScroll);
    }, []);

    const newArrivalsScrollRef = useRef<HTMLDivElement>(null);

    const scrollNewArrivals = (direction: 'left' | 'right') => {
        if (newArrivalsScrollRef.current) {
            const offset = direction === 'left' ? -340 : 340;
            newArrivalsScrollRef.current.scrollBy({ left: offset, behavior: 'smooth' });
        }
    };

    const handleOrderWhatsApp = (product: ProductProps, selColour?: string, selSize?: string) => {
        const shopper = shopperName.trim() || 'Shopper';
        const colourText = selColour && selColour !== 'Standard' ? ` in Colour: ${selColour}` : '';
        const sizeText = selSize && selSize !== 'Standard' ? ` in Size: ${selSize}` : '';
        const msg = `Hi! I'm ${shopper}. I'd like to order *${product.title}* (${product.category})${colourText}${sizeText} from Sana Mart.\n\nPlease confirm availability!`;
        window.open(`https://wa.me/260762743458?text=${encodeURIComponent(msg)}`, '_blank');
    };

    const newArrivals = useMemo(() => {
        const news = products.filter(p => p.badge?.toLowerCase() === 'new' || p.badgeVariant === 'new');
        return news.length > 0 ? news : products.slice(0, 8);
    }, [products]);

    const bestSellers = useMemo(() => {
        const matching = products.filter(p => {
            const b = (p.badge || '').toLowerCase();
            return b === 'hot' || b === 'sale' || b === 'bestseller' || p.badgeVariant === 'sale';
        });
        if (matching.length >= 3) return matching.slice(0, 3);
        const combined = [...matching];
        for (const p of products) {
            if (!combined.some(item => item.id === p.id)) {
                combined.push(p);
                if (combined.length === 3) break;
            }
        }
        return combined.slice(0, 3);
    }, [products]);

    const dynamicCategories = useMemo(() => {
        const list: { name: string; image: string; count: number }[] = [];
        const seenCategories = new Set<string>();
        const usedImages = new Set<string>();

        const categoryFallbacks: Record<string, string> = {
            'Tops': 'https://images.unsplash.com/photo-1521572267360-ee0c2909d518?auto=format&fit=crop&w=800&q=80',
            'Bottoms': 'https://images.unsplash.com/photo-1541099649105-f69ad21f3246?auto=format&fit=crop&w=800&q=80',
            'Outerwear': 'https://images.unsplash.com/photo-1551028719-00167b16eac5?auto=format&fit=crop&w=800&q=80',
            'Footwear': 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=800&q=80',
            'Accessories': 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=800&q=80',
            'Back to School': 'https://images.unsplash.com/photo-1588850561407-ed78c282e89b?auto=format&fit=crop&w=800&q=80',
            'Sale': 'https://images.unsplash.com/photo-1483985988355-763728e1935b?auto=format&fit=crop&w=800&q=80'
        };

        const pool = isCampaignOrPreview 
            ? products 
            : products.filter(p => p.category !== 'Independence');

        pool.forEach(p => {
            if (p.category && !seenCategories.has(p.category)) {
                seenCategories.add(p.category);
                const categoryProducts = pool.filter(item => item.category === p.category);
                let repImage = categoryProducts.find(item => item.image && !usedImages.has(item.image))?.image;
                if (!repImage) {
                    repImage = categoryProducts[0]?.image || categoryFallbacks[p.category] || '/logo.png';
                }
                usedImages.add(repImage);
                list.push({
                    name: p.category,
                    image: repImage,
                    count: categoryProducts.length
                });
            }
        });
        return list;
    }, [products, isCampaignOrPreview]);

    const weeklyProduct = useMemo(() => {
        const pool = isCampaignOrPreview 
            ? products 
            : products.filter(p => p.category !== 'Independence');
        return getWeeklyProduct(pool) || pool[0] || null;
    }, [products, isCampaignOrPreview]);

    const heroProductImage = useMemo(() => {
        if (!products || products.length === 0) {
            return 'https://images.unsplash.com/photo-1542272604-787c3835535d?auto=format&fit=crop&w=1600&q=80';
        }
        const weekly = weeklyProduct;
        const isFirstProductWeekly = weekly && products[0] && (products[0].id === weekly.id || products[0].title === weekly.title);
        if (isFirstProductWeekly) {
            return products[1]?.image || products[0]?.image || 'https://images.unsplash.com/photo-1542272604-787c3835535d?auto=format&fit=crop&w=1600&q=80';
        }
        return products[0]?.image || 'https://images.unsplash.com/photo-1542272604-787c3835535d?auto=format&fit=crop&w=1600&q=80';
    }, [products, weeklyProduct]);

    const effectiveHeroImage = useMemo(() => {
        if (heroImageUrl && heroImageUrl.trim()) {
            return heroImageUrl;
        }
        return heroProductImage;
    }, [heroImageUrl, heroProductImage]);

    useEffect(() => {
        const matchedSeasonal = SEASONAL_SECTION_KEYS.find(k => SEASONAL_REGISTRY[k].label === activeCatalogTab);
        if (matchedSeasonal && !isSectionVisible(matchedSeasonal)) {
            setActiveCatalogTab('All');
        }
    }, [isSectionVisible, activeCatalogTab]);

    const isSeasonalItem = useCallback((p: ProductProps) => {
        if (p.category === 'Independence' || p.id?.startsWith('p-indep-') || p.title?.toLowerCase().includes('independence')) {
            return { isSeasonal: true, key: 'independence' as SeasonalSectionKey };
        }
        for (const k of SEASONAL_SECTION_KEYS) {
            const cfg = SEASONAL_REGISTRY[k];
            if (p.category === cfg.label || p.id?.startsWith(`p-seasonal-${k}-`) || p.seasonalKey === k) {
                return { isSeasonal: true, key: k };
            }
        }
        return { isSeasonal: false, key: null };
    }, []);

    const filteredProducts = useMemo(() => {
        const pool = products.filter(p => {
            const check = isSeasonalItem(p);
            if (check.isSeasonal) {
                return isSectionVisible(check.key!);
            }
            return true;
        });

        if (activeCatalogTab === 'All') {
            return pool;
        }
        if (activeCatalogTab === 'Sale') {
            return pool.filter(p => p.badgeVariant === 'sale' || p.category === 'Sale' || Boolean(p.wasPrice));
        }
        return pool.filter(p => p.category === activeCatalogTab);
    }, [products, activeCatalogTab, isSectionVisible, isSeasonalItem]);

    return (
        <div className="theme-mart min-h-screen bg-surface selection:bg-primary-accent selection:text-white">
            <ShopperNameModal 
                isOpen={isShopperNameModalOpen} 
                onSave={handleSaveShopperName} 
            />

            {/* Happy Independence Day Modal (24 October / ?previewIndependence=1) */}
            <IndependenceDayModal
                onShopNow={() => {
                    setActiveCatalogTab('Independence');
                    setTimeout(() => {
                        const target = document.getElementById('catalog') || document.getElementById('new-arrivals');
                        if (target) {
                            target.scrollIntoView({ behavior: 'smooth' });
                        }
                    }, 100);
                }}
            />

            <PromoProductOptionModal
                isOpen={!!promoOptionProduct}
                onClose={() => setPromoOptionProduct(null)}
                product={promoOptionProduct}
            />

            <CalendarQuoteModal
                isOpen={!!calendarQuoteItem}
                onClose={() => setCalendarQuoteItem(null)}
                item={calendarQuoteItem}
                whatsappNumber={WHATSAPP_STORE_NUMBER}
            />
            
            {isStaffEntranceOpen && (
                isAuthenticated ? (
                    <StaffEntranceModal 
                        isOpen={true} 
                        onClose={handleCloseAdmin} 
                        onLogout={handleCloseAdmin}
                        logoUrl={logoUrl}
                        hasUnsavedChanges={hasUnsavedChanges}
                        isSavingSettings={isSavingSettings}
                        saveMessage={saveMessage}
                        handleLogoUpload={handleLogoUpload}
                        saveSettings={saveSettings}
                        refreshStore={fetchProducts}
                        logoReady={logoReady}
                        onClickImage={(src, title) => setEnlargedImage({ src, title: title || '' })}
                        heroImageUrl={heroImageUrl}
                        onUpdateHeroImage={handleUpdateHeroImage}
                        onResetHeroImage={handleResetHeroImage}
                        independenceItems={independenceItems}
                        onUpdateIndependenceItems={handleUpdateIndependenceItems}
                        seasonalFlags={seasonalFlags}
                        seasonalContent={seasonalContent}
                        onUpdateSeasonalData={handleUpdateSeasonalData}
                    />
                ) : (
                    <LoginModal 
                        isOpen={true} 
                        onClose={() => setIsStaffEntranceOpen(false)} 
                        onLocalAuth={() => setIsAuthenticated(true)}
                    />
                )
            )}
            <BackToMediaButton logoUrl={mediaLogoUrl} mediaLogoReady={mediaLogoReady} />
            <AnimatePresence>
                {loading && <Preloader logoUrl={logoUrl} logoReady={logoReady} />}
            </AnimatePresence>

            {/* Generic Preview mode badge */}
            {previewKey && (
                <div className="fixed bottom-6 right-6 z-[999] bg-black/90 text-white backdrop-blur-md px-4 py-3 rounded-2xl border border-white/20 shadow-2xl flex items-center gap-3">
                    <span className="w-2.5 h-2.5 rounded-full bg-amber-400 animate-pulse shrink-0" />
                    <div className="text-left">
                        <p className="text-[10px] font-headline font-black uppercase tracking-wider text-amber-300">
                            Preview mode — hidden from visitors
                        </p>
                        <p className="text-[9px] text-neutral-300">
                            Showing: <span className="font-bold text-white capitalize">{SEASONAL_REGISTRY[previewKey]?.label || previewKey}</span>
                        </p>
                    </div>
                    <a
                        href="/mart"
                        className="ml-2 text-[9px] font-bold uppercase tracking-wider bg-white/10 hover:bg-white/20 px-2.5 py-1 rounded-lg text-white transition-colors"
                    >
                        Exit Preview
                    </a>
                </div>
            )}

            {/* Active Seasonal Announcement Bars */}
            {isSectionVisible('independence') && (
                <AnnouncementBar 
                    forceVisible={true}
                    text={seasonalContent.independence?.announcementBarText}
                    ctaText={seasonalContent.independence?.announcementCtaText}
                />
            )}
            {activeSeasonalKeys.filter(k => k !== 'independence').map(key => (
                <SeasonalAnnouncementBar
                    key={key}
                    section={SEASONAL_REGISTRY[key]}
                    content={seasonalContent[key] || SEASONAL_REGISTRY[key].defaultContent}
                    isPreview={previewKey === key}
                    onNavigateToSection={(sKey) => {
                        const label = SEASONAL_REGISTRY[sKey as SeasonalSectionKey]?.label;
                        if (label) setActiveCatalogTab(label);
                        setTimeout(() => {
                            const el = document.getElementById('catalog') || document.getElementById('new-arrivals');
                            if (el) el.scrollIntoView({ behavior: 'smooth' });
                        }, 100);
                    }}
                />
            ))}

            {/* 1. NAVIGATION */}
            <nav className="sticky top-0 w-full z-40 bg-white border-b border-black/5 transition-all duration-300 py-3.5 px-4 sm:px-6 md:px-8 shadow-xs">
                <div className="max-w-[1700px] mx-auto flex justify-between items-center">
                    {/* Left: Logo */}
                    <div className="flex items-center gap-2.5 cursor-pointer" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}>
                        {logoReady ? <Logo customSrc={logoUrl} size="md" mode="mart" /> : <div style={{ height: '40px', width: 'auto' }} />}
                        <span className="font-headline font-bold text-xl sm:text-2xl text-black tracking-tight leading-none">
                            Sana Mart<span className="text-primary-accent">.</span>
                        </span>
                    </div>

                    {/* Center: Links — Plus Jakarta Sans, medium weight, 14px, no letter spacing */}
                    <div className="hidden md:flex items-center gap-8 font-headline font-medium text-[14px] text-black/75">
                        <button
                            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
                            className="hover:text-black transition-colors cursor-pointer"
                        >
                            Home
                        </button>
                        <button
                            onClick={() => document.getElementById('new-arrivals')?.scrollIntoView({ behavior: 'smooth' })}
                            className="hover:text-black transition-colors cursor-pointer"
                        >
                            New Arrivals
                        </button>
                        <button
                            onClick={() => document.getElementById('best-sellers')?.scrollIntoView({ behavior: 'smooth' })}
                            className="hover:text-black transition-colors cursor-pointer"
                        >
                            Best Sellers
                        </button>
                        <button
                            onClick={() => document.getElementById('categories')?.scrollIntoView({ behavior: 'smooth' })}
                            className="hover:text-black transition-colors cursor-pointer"
                        >
                            Categories
                        </button>
                    </div>

                    {/* Right: Icons with count badges */}
                    <div className="flex items-center gap-4 sm:gap-6">
                        <button
                            onClick={() => {
                                if (!shopperName) setIsShopperNameModalOpen(true);
                                else setIsWishlistOpen(true);
                            }}
                            className="relative p-2 flex items-center justify-center cursor-pointer text-black hover:text-primary-accent transition-colors"
                            title="Wishlist"
                        >
                            <Heart size={21} className={wishlist.length > 0 ? 'text-black fill-black' : 'text-black'} />
                            {wishlist.length > 0 && (
                                <span className="absolute -top-0.5 -right-0.5 w-4 h-4 bg-black text-[9px] rounded-full flex items-center justify-center text-white font-headline font-bold shadow-sm">
                                    {wishlist.length}
                                </span>
                            )}
                        </button>
                        <button
                            onClick={() => {
                                if (!shopperName) setIsShopperNameModalOpen(true);
                                else setIsCartOpen(true);
                            }}
                            className="relative p-2 flex items-center justify-center cursor-pointer text-black hover:text-primary-accent transition-colors"
                            title="Cart"
                        >
                            <ShoppingBag size={21} className={cart.length > 0 ? 'text-black' : 'text-black'} />
                            {cart.length > 0 && (
                                <span className="absolute -top-0.5 -right-0.5 w-4 h-4 bg-primary-accent text-[9px] rounded-full flex items-center justify-center text-white font-headline font-bold shadow-sm">
                                    {cart.length}
                                </span>
                            )}
                        </button>
                    </div>
                </div>
            </nav>

            <CartDrawer 
                isOpen={isCartOpen}
                onClose={() => setIsCartOpen(false)}
                cart={cart}
                removeFromCart={removeFromCart}
                shopperName={shopperName}
                toggleWishlist={toggleWishlist}
                wishlist={wishlist}
                onClickImage={(src, title) => setEnlargedImage({ src, title: title || '' })}
            />

            <WishlistDrawer
                isOpen={isWishlistOpen}
                onClose={() => setIsWishlistOpen(false)}
                wishlist={wishlist}
                products={products}
                toggleWishlist={toggleWishlist}
                onAddToCart={addToCart}
                onClickImage={(src, title) => setEnlargedImage({ src, title: title || '' })}
            />

            {/* 3. HERO SECTION — Two columns side by side on desktop (50% / 50%), stacked on mobile (image top, text bottom) */}
            <header className="relative w-full bg-white border-b border-black/5 overflow-hidden min-h-[100svh] min-[768px]:h-[calc(100dvh-72px)] min-[768px]:min-h-[calc(100dvh-72px)] flex flex-col min-[768px]:flex-row">
                {/* Right column: Image covers entire right panel full bleed with multi-angle adaptive gradient blending smoothly into white */}
                <div className="order-1 min-[768px]:order-2 w-full min-[768px]:w-1/2 h-[60vw] min-[768px]:h-full relative overflow-hidden bg-white shrink-0 p-0 m-0 rounded-none">
                    <img
                        src={(effectiveHeroImage && effectiveHeroImage.trim()) ? effectiveHeroImage.trim() : 'https://images.unsplash.com/photo-1542272604-787c3835535d?auto=format&fit=crop&w=1600&q=80'}
                        alt="Curated Lusaka Fashion Drop"
                        className="w-full h-full object-cover block"
                        loading="eager"
                        referrerPolicy="no-referrer"
                    />
                    {/* Automatic adaptive multi-stop gradient overlays that seamlessly melt ANY uploaded image into the white page */}
                    {/* Desktop: Smooth left-to-right white gradient fading into transparent */}
                    <div 
                        className="absolute inset-0 pointer-events-none hidden min-[768px]:block bg-[linear-gradient(to_right,#ffffff_0%,rgba(255,255,255,0.92)_14%,rgba(255,255,255,0.45)_32%,rgba(255,255,255,0.08)_55%,transparent_75%)]"
                    />
                    {/* Mobile: Smooth bottom fade melting into white text section below */}
                    <div 
                        className="absolute inset-0 pointer-events-none min-[768px]:hidden bg-[linear-gradient(to_bottom,transparent_25%,rgba(255,255,255,0.4)_55%,rgba(255,255,255,0.88)_82%,#ffffff_100%)]"
                    />
                    {/* Bottom edge fade for desktop & mobile to blend into next section */}
                    <div 
                        className="absolute inset-x-0 bottom-0 h-36 pointer-events-none bg-[linear-gradient(to_top,#ffffff_0%,rgba(255,255,255,0.7)_40%,transparent_100%)]"
                    />
                    {/* Subtle top edge fade so no hard line at the top header border */}
                    <div 
                        className="absolute inset-x-0 top-0 h-16 pointer-events-none bg-[linear-gradient(to_bottom,#ffffff_0%,rgba(255,255,255,0.4)_50%,transparent_100%)]"
                    />
                </div>

                {/* Left column: 50% width, full height, perfectly vertically centered using display flex, flex-direction column, justify-content center */}
                <div className="order-2 min-[768px]:order-1 w-full min-[768px]:w-1/2 h-full bg-white flex flex-col justify-center items-center text-center min-[768px]:items-start min-[768px]:text-left px-4 sm:px-8 md:px-12 lg:px-16 xl:px-20 pt-10 pb-[100px] min-[768px]:py-0 flex-1">
                    <div className="max-w-xl w-full flex flex-col items-center min-[768px]:items-start">
                        <h1 
                            className="font-headline text-black leading-[1.05] tracking-tight"
                            style={{ 
                                fontWeight: 900, 
                                fontSize: 'clamp(2rem, 8vw, 5rem)' 
                            }}
                        >
                            Discover Pieces<br />
                            <span style={{ color: '#FF5C2F' }}>You'll Love.</span>
                        </h1>
                        <p 
                            className="font-sans leading-relaxed mt-4"
                            style={{ fontSize: '16px', color: '#666' }}
                        >
                            Curated weekly drops for Lusaka's streets.
                        </p>
                        <div className="mt-8 flex flex-col sm:flex-row items-center gap-4 w-full sm:w-auto">
                            <button
                                onClick={() => document.getElementById('catalog')?.scrollIntoView({ behavior: 'smooth' })}
                                className="w-full sm:w-auto text-white rounded-full transition-opacity hover:opacity-90 cursor-pointer text-center min-h-[44px] flex items-center justify-center shadow-sm"
                                style={{
                                    backgroundColor: '#FF5C2F',
                                    padding: '14px 32px',
                                    fontWeight: 700,
                                    fontSize: '15px'
                                }}
                            >
                                Shop Now
                            </button>
                            <button
                                onClick={() => document.getElementById('catalog')?.scrollIntoView({ behavior: 'smooth' })}
                                className="w-full sm:w-auto bg-transparent text-black rounded-full transition-colors hover:bg-black hover:text-white cursor-pointer text-center min-h-[44px] flex items-center justify-center"
                                style={{
                                    border: '2px solid #000',
                                    padding: '14px 32px',
                                    fontWeight: 700,
                                    fontSize: '15px'
                                }}
                            >
                                View Catalogue
                            </button>
                        </div>
                    </div>
                </div>
            </header>

            {/* Branded Independence Merch Campaign Promo Banner */}
            {isSectionVisible('independence') && (
                <IndependencePromoBanner 
                    items={(seasonalContent.independence?.items ? seasonalContent.independence.items.map(item => ({
                        id: item.id,
                        title: item.title,
                        subtitle: item.subtitle || item.description || '',
                        category: item.category || 'Independence',
                        image: item.image,
                        price: typeof item.price === 'number' ? `K${item.price}` : (item.price || 'K250')
                    })) : independenceItems)}
                    forceVisible={true}
                    onShopClick={() => {
                        setActiveCatalogTab('Independence');
                        setTimeout(() => {
                            const target = document.getElementById('catalog') || document.getElementById('new-arrivals');
                            if (target) {
                                target.scrollIntoView({ behavior: 'smooth' });
                            }
                        }, 100);
                    }}
                />
            )}

            {/* Active Seasonal Section Promo Banners */}
            {activeSeasonalKeys.filter(k => k !== 'independence').map(key => (
                <SeasonalPromoBanner
                    key={key}
                    section={SEASONAL_REGISTRY[key]}
                    content={seasonalContent[key] || SEASONAL_REGISTRY[key].defaultContent}
                    onExploreSection={(sKey) => {
                        const label = SEASONAL_REGISTRY[sKey as SeasonalSectionKey]?.label;
                        if (label) setActiveCatalogTab(label);
                        setTimeout(() => {
                            const el = document.getElementById('catalog') || document.getElementById('new-arrivals');
                            if (el) el.scrollIntoView({ behavior: 'smooth' });
                        }, 100);
                    }}
                    onRequestQuote={(item) => {
                        setCalendarQuoteItem({
                            id: item.id,
                            title: item.title,
                            category: item.category || SEASONAL_REGISTRY[key].label,
                            image: item.image,
                            description: item.description
                        });
                    }}
                    onAddToCart={(item) => {
                        addToCart({
                            id: item.id,
                            title: item.title,
                            image: item.image,
                            colour: item.colours?.[0] || 'Standard',
                            size: item.sizes?.[0] || 'Standard'
                        });
                    }}
                    onClickImage={(src, title) => setEnlargedImage({ src, title: title || '' })}
                />
            ))}

            {/* 4. TRUST BADGES — White background, responsive grid with SVG icons */}
            <section className="bg-white py-[clamp(24px,6vw,48px)] md:py-16 lg:py-20 border-b border-black/5 relative z-10">
                <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 sm:gap-8">
                        <div className="flex items-center gap-3.5 justify-start sm:justify-center p-2">
                            <div className="flex items-center justify-center text-[#FF5C2F] shrink-0">
                                <Truck size={28} />
                            </div>
                            <div>
                                <h4 className="font-headline font-bold text-sm text-black">Lusaka Delivery</h4>
                                <p className="text-xs text-neutral-500 font-sans mt-0.5">Fast delivery to you</p>
                            </div>
                        </div>
                        <div className="flex items-center gap-3.5 justify-start sm:justify-center p-2">
                            <div className="flex items-center justify-center text-[#FF5C2F] shrink-0">
                                <ShieldCheck size={28} />
                            </div>
                            <div>
                                <h4 className="font-headline font-bold text-sm text-black">Verified Quality</h4>
                                <p className="text-xs text-neutral-500 font-sans mt-0.5">Authentic drop guarantee</p>
                            </div>
                        </div>
                        <div className="flex items-center gap-3.5 justify-start sm:justify-center p-2">
                            <div className="flex items-center justify-center text-[#FF5C2F] shrink-0">
                                <MessageCircle size={28} />
                            </div>
                            <div>
                                <h4 className="font-headline font-bold text-sm text-black">WhatsApp Orders</h4>
                                <p className="text-xs text-neutral-500 font-sans mt-0.5">Order in seconds</p>
                            </div>
                        </div>
                        <div className="flex items-center gap-3.5 justify-start sm:justify-center p-2">
                            <div className="flex items-center justify-center text-[#FF5C2F] shrink-0">
                                <Calendar size={28} />
                            </div>
                            <div>
                                <h4 className="font-headline font-bold text-sm text-black">Weekly Drops</h4>
                                <p className="text-xs text-neutral-500 font-sans mt-0.5">Fresh piece every Monday</p>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* 5. SHOP BY CATEGORY — Responsive grid, no horizontal scroll */}
            <section id="categories" className="py-[clamp(24px,6vw,48px)] md:py-16 lg:py-20 bg-white relative z-10 border-b border-black/5">
                <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="mb-6 sm:mb-12">
                        <span className="text-[#FF5C2F] font-headline font-bold uppercase tracking-wider text-xs block mb-2">EXPLORE COLLECTIONS</span>
                        <h2 className="font-headline font-bold text-[clamp(1.75rem,6vw,4rem)] text-black tracking-tight leading-tight">
                            Shop by Category<span className="text-[#FF5C2F]">.</span>
                        </h2>
                    </div>

                    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-6">
                        {dynamicCategories.map((cat) => (
                            <div
                                key={cat.name}
                                onClick={() => {
                                    setActiveCatalogTab(cat.name);
                                    document.getElementById('catalog')?.scrollIntoView({ behavior: 'smooth' });
                                }}
                                className="group relative h-[180px] md:h-[280px] lg:h-[320px] rounded-xl sm:rounded-2xl overflow-hidden cursor-pointer shadow-sm hover:shadow-xl transition-all duration-300 bg-neutral-900"
                            >
                                <img
                                    src={(cat.image && cat.image.trim()) ? cat.image.trim() : '/logo.png'}
                                    alt={cat.name}
                                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 opacity-80 group-hover:opacity-90"
                                    loading="lazy"
                                    referrerPolicy="no-referrer"
                                />
                                <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-transparent" />
                                <div className="absolute inset-x-0 bottom-0 p-3 sm:p-5 md:p-6 flex flex-col justify-end">
                                    <span className="text-[10px] sm:text-xs font-sans text-white/60 mb-0.5 sm:mb-1">
                                        {cat.count} {cat.count === 1 ? 'Item' : 'Items'}
                                    </span>
                                    <h3 className="font-headline font-bold text-sm sm:text-lg md:text-xl text-white mb-1 sm:mb-2 tracking-tight line-clamp-1">
                                        {cat.name}
                                    </h3>
                                    <div className="flex items-center gap-1.5 text-[#FF5C2F] font-headline font-bold text-[10px] sm:text-xs group-hover:translate-x-1 transition-transform">
                                        <span>Shop Now</span>
                                        <span>&rarr;</span>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* 6. NEW ARRIVALS — Light grey background (#F9F9F9), responsive grid */}
            <section id="new-arrivals" className="py-[clamp(24px,6vw,48px)] md:py-16 lg:py-20 bg-[#F9F9F9] relative z-10 border-b border-black/5">
                <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4 mb-6 sm:mb-12">
                        <div>
                            <span className="text-[#FF5C2F] font-headline font-bold uppercase tracking-wider text-xs block mb-2">JUST IN</span>
                            <h2 className="font-headline font-bold text-[clamp(1.75rem,6vw,4rem)] text-black tracking-tight leading-tight">
                                New Arrivals<span className="text-[#FF5C2F]">.</span>
                            </h2>
                        </div>
                        <button
                            onClick={() => {
                                setActiveCatalogTab('All');
                                document.getElementById('catalog')?.scrollIntoView({ behavior: 'smooth' });
                            }}
                            className="text-xs font-headline font-bold uppercase tracking-wider text-black hover:text-[#FF5C2F] transition-colors flex items-center gap-1.5 cursor-pointer min-h-[44px]"
                        >
                            <span>View All New Arrivals</span>
                            <span>&rarr;</span>
                        </button>
                    </div>

                    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-6">
                        {newArrivals.map((p, i) => (
                            <ProductCard
                                key={p.id || i}
                                {...p}
                                delay={0}
                                isWishlisted={wishlist.includes(p.id)}
                                toggleWishlist={toggleWishlist}
                                onAddToCart={addToCart}
                                onRequestQuote={(product) => setCalendarQuoteItem(product)}
                                onClickImage={(src, title) => setEnlargedImage({ src, title: title || '' })}
                                imageContainerClassName="h-[160px] md:h-[220px] aspect-auto"
                            />
                        ))}
                    </div>
                </div>
            </section>

            {/* 7. BEST SELLERS — White background, 3 cards */}
            <section id="best-sellers" className="py-[clamp(24px,6vw,48px)] md:py-16 lg:py-20 bg-white relative z-10 border-b border-black/5">
                <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="mb-6 sm:mb-12">
                        <span className="text-[#FF5C2F] font-headline font-bold uppercase tracking-wider text-xs block mb-2">MOST WANTED</span>
                        <h2 className="font-headline font-bold text-[clamp(1.75rem,6vw,4rem)] text-black tracking-tight leading-tight">
                            Best Sellers<span className="text-[#FF5C2F]">.</span>
                        </h2>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6">
                        {bestSellers.map((product) => (
                            <BestSellerCard
                                key={product.id}
                                product={product}
                                onWhatsAppOrder={handleOrderWhatsApp}
                                onAddToCart={addToCart}
                                isWishlisted={wishlist.includes(product.id)}
                                toggleWishlist={toggleWishlist}
                                onClickImage={(src, title) => setEnlargedImage({ src, title: title || '' })}
                            />
                        ))}
                    </div>
                </div>
            </section>

            {/* 8. PRODUCT OF THE WEEK */}
            <div id="product-of-the-week" className="bg-white relative z-10 border-b border-black/5">
                <style>{`
                    @media (max-width: 767px) {
                        #product-of-the-week section {
                            padding-top: clamp(24px, 6vw, 48px) !important;
                            padding-bottom: clamp(24px, 6vw, 48px) !important;
                        }
                        #product-of-the-week h2 {
                            font-size: clamp(1.75rem, 6vw, 4rem) !important;
                            line-height: 1.1 !important;
                        }
                        #product-of-the-week .bg-surface-low {
                            padding: 16px !important;
                            border-radius: 1.25rem !important;
                            gap: 1.25rem !important;
                        }
                        #product-of-the-week .aspect-\\[4\\/5\\],
                        #product-of-the-week .aspect-square,
                        #product-of-the-week .md\\:col-span-6:first-child > div {
                            height: 280px !important;
                            aspect-ratio: auto !important;
                        }
                        #product-of-the-week .grid.grid-cols-3 {
                            display: none !important;
                        }
                    }
                `}</style>
                <ProductOfTheWeek
                    products={products}
                    onAddToCart={addToCart}
                    wishlist={wishlist}
                    toggleWishlist={toggleWishlist}
                    onClickImage={(src, title) => setEnlargedImage({ src, title: title || '' })}
                />
            </div>

            {/* 10. THE CATALOGUE — 2 col mobile, 2 col sm, 3 col md, 4 col xl+ */}
            <section id="catalog" className="px-4 sm:px-6 lg:px-8 py-[clamp(24px,6vw,48px)] md:py-16 lg:py-20 z-10 relative bg-white border-b border-black/5">
                <div className="max-w-[1400px] mx-auto">
                    <div className="flex flex-col lg:flex-row justify-between items-start lg:items-end gap-6 sm:gap-10 mb-6 sm:mb-12">
                        <div>
                            <span className="text-[#FF5C2F] font-headline font-bold uppercase tracking-wider text-xs block mb-2">COMPLETE COLLECTION</span>
                            <h2 className="font-headline font-bold text-[clamp(1.75rem,6vw,4rem)] text-black tracking-tight leading-tight">
                                The Catalogue<span className="text-[#FF5C2F]">.</span>
                            </h2>
                        </div>
                        <div className="flex flex-wrap gap-2.5">
                            {categories.map(cat => (
                                <CategoryPill
                                    key={cat}
                                    label={cat}
                                    active={activeCatalogTab === cat}
                                    onClick={() => setActiveCatalogTab(cat)}
                                />
                            ))}
                        </div>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-6 lg:gap-8">
                        {productsLoading ? (
                            Array.from({ length: 8 }).map((_, i) => (
                                <div key={i} className="flex flex-col gap-4">
                                    <div className="aspect-[4/5] rounded-2xl bg-neutral-100 animate-pulse" />
                                    <div className="h-3 w-2/3 rounded-full bg-neutral-100 animate-pulse" />
                                    <div className="h-5 w-full rounded-full bg-neutral-100 animate-pulse" />
                                </div>
                            ))
                        ) : filteredProducts.map((p, i) => (
                            <ProductCard 
                                key={p.id || i} 
                                {...p} 
                                delay={(i % 4) * 0.05} 
                                isWishlisted={wishlist.includes(p.id)}
                                toggleWishlist={toggleWishlist}
                                onAddToCart={addToCart}
                                onRequestQuote={(product) => setCalendarQuoteItem(product)}
                                onClickImage={(src, title) => setEnlargedImage({ src, title: title || '' })}
                            />
                        ))}
                        {!productsLoading && filteredProducts.length === 0 && (
                            <div className="col-span-full py-20 text-center">
                                <p className="text-muted-foreground font-bold uppercase text-xs tracking-wider">No items found in this category.</p>
                            </div>
                        )}
                    </div>
                </div>
            </section>

            {/* 11. FOOTER — 4-column layout, black background */}
            <footer className="bg-[#000000] text-white z-20 relative pt-[clamp(24px,6vw,48px)] md:pt-16 pb-8 px-4 sm:px-8">
                <div className="max-w-[1400px] mx-auto">
                    {/* Columns on desktop: grid-cols-4, tablet: grid-cols-2, mobile: 1 column */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-10 sm:gap-12 pb-12 border-b border-[#222222]">
                        {/* Column 1 — Brand */}
                        <div className="flex flex-col gap-4">
                            <div className="flex items-center gap-3 cursor-pointer" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}>
                                {logoReady ? <Logo customSrc={logoUrl} size="md" mode="mart" /> : <div style={{ height: '40px', width: 'auto' }} />}
                                <span className="font-headline font-bold text-2xl text-white tracking-tight leading-none">
                                    Sana Mart<span className="text-[#FF5C2F]">.</span>
                                </span>
                            </div>
                            <p className="font-sans text-sm text-[#888888] leading-relaxed max-w-sm">
                                Curated drops for Lusaka's streets. Discover pieces you'll love.
                            </p>
                            <div className="flex items-center gap-2 mt-1 text-xs text-[#AAAAAA]">
                                <span className="w-2 h-2 rounded-full bg-emerald-500 inline-block animate-pulse" />
                                <span>Order directly on WhatsApp</span>
                            </div>
                        </div>

                        {/* Column 2 — Shop */}
                        <div className="flex flex-col">
                            <h4 className="font-headline font-bold text-[11px] tracking-[0.2em] text-[#FF5C2F] uppercase mb-4">
                                SHOP
                            </h4>
                            <div className="flex flex-col gap-2.5 font-sans text-sm text-[#888888]">
                                <button
                                    onClick={() => {
                                        setActiveCatalogTab('All');
                                        document.getElementById('catalog')?.scrollIntoView({ behavior: 'smooth' });
                                    }}
                                    className="text-left hover:text-white transition-colors cursor-pointer bg-transparent border-none p-0"
                                >
                                    All Collections
                                </button>
                                <button
                                    onClick={() => document.getElementById('new-arrivals')?.scrollIntoView({ behavior: 'smooth' })}
                                    className="text-left hover:text-white transition-colors cursor-pointer bg-transparent border-none p-0"
                                >
                                    New Arrivals
                                </button>
                                <button
                                    onClick={() => document.getElementById('best-sellers')?.scrollIntoView({ behavior: 'smooth' })}
                                    className="text-left hover:text-white transition-colors cursor-pointer bg-transparent border-none p-0"
                                >
                                    Best Sellers
                                </button>
                                <button
                                    onClick={() => document.getElementById('product-of-the-week')?.scrollIntoView({ behavior: 'smooth' })}
                                    className="text-left hover:text-white transition-colors cursor-pointer bg-transparent border-none p-0"
                                >
                                    Weekly Drop
                                </button>
                            </div>
                        </div>

                        {/* Column 3 — Company */}
                        <div className="flex flex-col">
                            <h4 className="font-headline font-bold text-[11px] tracking-[0.2em] text-[#FF5C2F] uppercase mb-4">
                                SANA MART
                            </h4>
                            <div className="flex flex-col gap-2.5 font-sans text-sm text-[#888888]">
                                <button
                                    onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
                                    className="text-left hover:text-white transition-colors cursor-pointer bg-transparent border-none p-0"
                                >
                                    About
                                </button>
                                <button
                                    onClick={() => document.getElementById('categories')?.scrollIntoView({ behavior: 'smooth' })}
                                    className="text-left hover:text-white transition-colors cursor-pointer bg-transparent border-none p-0"
                                >
                                    How It Works
                                </button>
                                <a
                                    href="https://wa.me/260762743458?text=Hi%20Sana%20Mart!%20I'd%20like%20to%20know%20more%20about%20Lusaka%20delivery."
                                    target="_blank"
                                    rel="noreferrer"
                                    className="hover:text-white transition-colors"
                                >
                                    Lusaka Delivery
                                </a>
                                <a
                                    href="https://wa.me/260762743458?text=Hi%20Sana%20Mart!%20I%20have%20a%20few%20questions%20about%20your%20drops."
                                    target="_blank"
                                    rel="noreferrer"
                                    className="hover:text-white transition-colors"
                                >
                                    FAQs
                                </a>
                            </div>
                        </div>

                        {/* Column 4 — Get In Touch */}
                        <div className="flex flex-col">
                            <h4 className="font-headline font-bold text-[11px] tracking-[0.2em] text-[#FF5C2F] uppercase mb-4">
                                GET IN TOUCH
                            </h4>
                            <div className="flex flex-col gap-2.5 font-sans text-sm text-[#888888]">
                                <a
                                    href="https://wa.me/260762743458"
                                    target="_blank"
                                    rel="noreferrer"
                                    className="hover:text-white transition-colors flex items-center gap-2"
                                >
                                    <MessageCircle size={15} className="text-[#FF5C2F] shrink-0" />
                                    <span>+260 762 743 458</span>
                                </a>
                                <span className="flex items-center gap-2">
                                    <span className="w-1.5 h-1.5 rounded-full bg-[#FF5C2F] shrink-0" />
                                    <span>Lusaka, Zambia</span>
                                </span>
                                <span className="flex items-center gap-2">
                                    <span className="w-1.5 h-1.5 rounded-full bg-[#FF5C2F] shrink-0" />
                                    <span>Every Monday @ 10:00 CAT</span>
                                </span>
                            </div>
                        </div>
                    </div>

                    {/* Bottom bar */}
                    <div className="pt-8 flex flex-col sm:flex-row justify-between items-center gap-4 font-sans text-xs text-[#666666]">
                        <div>
                            &copy; 2026 Sana Mart. All rights reserved. Designed and Created by Mupenda Chama.
                        </div>
                        <div>
                            <button
                                onClick={() => setIsStaffEntranceOpen(true)}
                                className="text-xs text-[#666666] hover:text-white transition-colors bg-transparent border-none p-0 cursor-pointer focus:outline-none"
                                title="Staff Entrance"
                            >
                                Styled by Sana Media Marketing
                            </button>
                        </div>
                    </div>
                </div>
            </footer>

            {/* Image Lightbox Modal */}
            <AnimatePresence>
                {enlargedImage && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.3 }}
                        className="fixed inset-0 bg-black/95 backdrop-blur-md z-[10000] flex flex-col items-center justify-center p-4 sm:p-8 cursor-zoom-out"
                        onClick={() => setEnlargedImage(null)}
                    >
                        {/* Close button */}
                        <button
                            type="button"
                            onClick={(e) => {
                                e.stopPropagation();
                                setEnlargedImage(null);
                            }}
                            className="absolute top-4 right-4 sm:top-6 sm:right-6 w-12 h-12 rounded-full bg-black/60 hover:bg-black/80 text-white flex items-center justify-center transition-all border border-white/20 z-[600] shadow-2xl scale-100 active:scale-95 cursor-pointer"
                            title="Close"
                        >
                            <X size={24} strokeWidth={2.5} />
                        </button>

                        <div className="relative w-[95vw] h-[75vh] max-w-4xl flex flex-col items-center gap-4">
                            <motion.div
                                initial={{ scale: 0.95, y: 10, opacity: 0 }}
                                animate={{ scale: 1, y: 0, opacity: 1 }}
                                exit={{ scale: 0.95, y: 10, opacity: 0 }}
                                transition={{ type: "spring", damping: 25, stiffness: 200 }}
                                className="w-full h-full relative flex items-center justify-center pointer-events-auto"
                                onClick={(e) => e.stopPropagation()}
                            >
                                <ZoomableImage
                                    src={(enlargedImage.src && enlargedImage.src.trim()) ? enlargedImage.src.trim() : '/logo.png'}
                                    alt={enlargedImage.title || ""}
                                    className="rounded-2xl shrink-0"
                                />
                            </motion.div>
                            {enlargedImage.title && (
                                <motion.div
                                    initial={{ opacity: 0, y: 10 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    transition={{ delay: 0.1 }}
                                    className="bg-black/40 backdrop-blur-sm px-6 py-3 rounded-full text-white text-xs font-headline font-black uppercase tracking-widest text-center max-w-md truncate border border-white/5"
                                >
                                    {enlargedImage.title}
                                </motion.div>
                            )}
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>

        </div>
    );
}
