import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, ShoppingBag, Sparkles } from 'lucide-react';
import {
  INDEPENDENCE_CAMPAIGN_CONFIG,
  isIndependenceCampaignActive,
  ZAMBIA_PALETTE
} from '../../config/independenceCampaign';
import { INDEPENDENCE_IMAGES } from '../../assets/independenceImages';

// Re-export campaign config at the top so it is immediately visible & editable
export { INDEPENDENCE_CAMPAIGN_CONFIG };

export interface MerchItem {
  id: string;
  title: string;
  subtitle: string;
  category: string;
  image: string;
  price?: string;
  fallbackIcon?: string;
}

export const DEFAULT_INDEPENDENCE_MERCH_ITEMS: MerchItem[] = [
  {
    id: 'merch-tee',
    title: 'Independence Commemorative Tee',
    subtitle: 'Embroidered national crest, heavyweight combed cotton, tailored unisex fit.',
    category: 'Apparel · 100% Combed Cotton',
    price: 'K250',
    image: INDEPENDENCE_IMAGES.tee,
    fallbackIcon: 'checkroom'
  },
  {
    id: 'merch-cap',
    title: 'Independence Snapback Cap',
    subtitle: 'Deep forest green twill with raised tricolor embroidery & brass buckle.',
    category: 'Headwear · Structured 6-Panel',
    price: 'K180',
    image: INDEPENDENCE_IMAGES.cap,
    fallbackIcon: 'sports_baseball'
  },
  {
    id: 'merch-mug',
    title: 'Independence Executive Mug',
    subtitle: 'Matte black ceramic with engraved copper independence insignia, 350ml.',
    category: 'Drinkware · Matte Ceramic',
    price: 'K120',
    image: INDEPENDENCE_IMAGES.mug,
    fallbackIcon: 'coffee'
  }
];

export const INDEPENDENCE_STORAGE_KEY = 'sana_mart_independence_items';

export const getSavedIndependenceItems = (): MerchItem[] => {
  if (typeof window === 'undefined') return DEFAULT_INDEPENDENCE_MERCH_ITEMS;
  try {
    const raw = localStorage.getItem(INDEPENDENCE_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed.map((item, idx) => {
          const fallback = DEFAULT_INDEPENDENCE_MERCH_ITEMS[idx] || DEFAULT_INDEPENDENCE_MERCH_ITEMS[0];
          return {
            id: item.id || fallback.id,
            title: item.title || fallback.title,
            subtitle: item.subtitle || fallback.subtitle,
            category: item.category || fallback.category,
            price: item.price || fallback.price || 'K250',
            image: item.image || fallback.image,
            fallbackIcon: item.fallbackIcon || fallback.fallbackIcon || 'checkroom'
          };
        });
      }
    }
  } catch (err) {
    console.warn('Error reading independence items from storage:', err);
  }
  return DEFAULT_INDEPENDENCE_MERCH_ITEMS;
};

interface IndependencePromoBannerProps {
  onShopClick?: () => void;
  className?: string;
  items?: MerchItem[];
  forceVisible?: boolean;
}

export const IndependencePromoBanner: React.FC<IndependencePromoBannerProps> = ({
  onShopClick,
  className = '',
  items,
  forceVisible
}) => {
  const navigate = useNavigate();

  // Campaign active check or URL override ?preview=independence or ?previewIndependence=1
  const isPreview = typeof window !== 'undefined' && 
    (new URLSearchParams(window.location.search).get('preview') === 'independence' ||
     new URLSearchParams(window.location.search).get('previewIndependence') === '1');

  const [isActive, setIsActive] = useState<boolean>(() => {
    if (forceVisible !== undefined) return forceVisible || isPreview;
    return isIndependenceCampaignActive() || isPreview;
  });

  const [merchItems, setMerchItems] = useState<MerchItem[]>(() => {
    return (items && items.length > 0) ? items : getSavedIndependenceItems();
  });

  useEffect(() => {
    if (items && items.length > 0) {
      setMerchItems(items);
    }
  }, [items]);

  useEffect(() => {
    if (forceVisible !== undefined) {
      setIsActive(forceVisible || isPreview);
    } else {
      const active = isIndependenceCampaignActive() || isPreview;
      setIsActive(active);
    }
  }, [forceVisible, isPreview]);

  useEffect(() => {
    const handleUpdate = () => {
      setMerchItems(getSavedIndependenceItems());
    };
    window.addEventListener('sana_mart_independence_updated', handleUpdate);
    window.addEventListener('storage', handleUpdate);
    return () => {
      window.removeEventListener('sana_mart_independence_updated', handleUpdate);
      window.removeEventListener('storage', handleUpdate);
    };
  }, []);

  // Track image load errors to ensure zero broken image frames
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  const handleImageError = (id: string) => {
    setFailedImages(prev => ({ ...prev, [id]: true }));
  };

  const handleShopAction = (e?: React.MouseEvent) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    if (onShopClick) {
      onShopClick();
      return;
    }
    if (typeof window !== 'undefined' && window.location.pathname.startsWith('/mart')) {
      const target = document.getElementById('catalog') || document.getElementById('new-arrivals');
      if (target) {
        target.scrollIntoView({ behavior: 'smooth' });
      }
    } else {
      navigate('/mart');
    }
  };

  const handleCollectionsAction = (e?: React.MouseEvent) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    if (typeof window !== 'undefined' && window.location.pathname.startsWith('/mart')) {
      const target = document.getElementById('catalog') || document.getElementById('categories');
      if (target) {
        target.scrollIntoView({ behavior: 'smooth' });
      }
    } else {
      navigate('/mart');
    }
  };

  // If outside the active campaign window (1 Oct - 25 Oct Lusaka time), do not render
  if (!isActive) {
    return null;
  }

  return (
    <section
      id="independence-promo"
      aria-label="Branded Independence Merch Promotion"
      className={`relative py-6 sm:py-10 md:py-14 px-3 sm:px-6 md:px-8 bg-surface overflow-hidden ${className}`}
    >
      <div className="max-w-7xl mx-auto">
        {/* Master Showcase Container */}
        <div className="relative rounded-2xl sm:rounded-[2rem] md:rounded-[2.5rem] bg-[#0c140e] text-white p-4 sm:p-8 md:p-12 lg:p-14 overflow-hidden border border-[#198A00]/25 shadow-2xl">
          
          {/* Subtle Zambian Flag Ribbon Accent at the Top Edge */}
          <div
            className="absolute top-0 left-0 right-0 h-[3px]"
            style={{
              background: `linear-gradient(90deg, 
                ${ZAMBIA_PALETTE.green} 0%, 
                ${ZAMBIA_PALETTE.green} 70%, 
                ${ZAMBIA_PALETTE.red} 70%, 
                ${ZAMBIA_PALETTE.red} 80%, 
                ${ZAMBIA_PALETTE.black} 80%, 
                ${ZAMBIA_PALETTE.black} 90%, 
                ${ZAMBIA_PALETTE.orange} 90%, 
                ${ZAMBIA_PALETTE.orange} 100%
              )`
            }}
            aria-hidden="true"
          />

          {/* Ambient Lighting Accents (Zambian Green & Warm Orange Glows) */}
          <div
            className="absolute -top-32 -left-32 w-96 h-96 rounded-full pointer-events-none blur-[120px] opacity-25"
            style={{ backgroundColor: ZAMBIA_PALETTE.green }}
            aria-hidden="true"
          />
          <div
            className="absolute -bottom-32 -right-32 w-96 h-96 rounded-full pointer-events-none blur-[120px] opacity-20"
            style={{ backgroundColor: ZAMBIA_PALETTE.orange }}
            aria-hidden="true"
          />

          {/* Header Row: Editorial Metadata & Kicker */}
          <div className="relative z-10 flex flex-col md:flex-row md:items-end justify-between gap-6 mb-8 sm:mb-10 md:mb-12">
            <div className="space-y-2.5 sm:space-y-4 max-w-2xl">
              {/* Unboxed Metadata Kicker (Anti-slop zero-pill discipline) */}
              <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 text-[10px] sm:text-xs font-semibold tracking-wider sm:tracking-widest uppercase text-white/70">
                <span className="text-[#198A00] font-black">24 OCTOBER</span>
                <span aria-hidden="true" className="text-white/30">·</span>
                <span className="text-[#EF7D00] font-bold">LIMITED EDITION</span>
              </div>

              {/* Bold Headline */}
              <h2 className="font-headline font-black text-2xl sm:text-4xl md:text-5xl lg:text-6xl uppercase tracking-tight leading-[1.05] sm:leading-[0.95] text-white break-words">
                Wear Your <span style={{ color: ZAMBIA_PALETTE.green }}>Independence</span>
                <span style={{ color: ZAMBIA_PALETTE.orange }}>.</span>
              </h2>

              {/* One-Line Pitch */}
              <p className="text-white/80 text-sm sm:text-base md:text-lg lg:text-xl font-medium leading-relaxed max-w-xl">
                Celebrate Zambia's Independence with exclusive limited-edition branded tees, embroidered caps, and executive ceramic mugs — proudly crafted by Sana.
              </p>
            </div>

            {/* CTA Button Link to Sana Mart */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 shrink-0 w-full sm:w-auto">
              <button
                type="button"
                onClick={handleShopAction}
                className="group relative w-full sm:w-auto inline-flex items-center justify-center gap-2.5 px-6 sm:px-7 py-3.5 sm:py-4 rounded-full font-bold text-xs sm:text-sm uppercase tracking-wider text-white shadow-lg active:scale-95 transition-all duration-200 cursor-pointer overflow-hidden min-h-[44px]"
                style={{
                  backgroundColor: ZAMBIA_PALETTE.green,
                  boxShadow: `0 8px 24px -4px rgba(25, 138, 0, 0.4)`
                }}
              >
                <ShoppingBag size={18} className="shrink-0" />
                <span>Shop Independence Merch</span>
                <ArrowRight size={18} className="shrink-0 group-hover:translate-x-1 transition-transform" />
              </button>
            </div>
          </div>

          {/* Product Cards Grid: Branded Tees, Caps, Mugs */}
          <div className="relative z-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
            {merchItems.map((item) => {
              const isImageBroken = failedImages[item.id];

              return (
                <div
                  key={item.id}
                  onClick={handleShopAction}
                  className="group relative flex flex-col bg-white/[0.04] hover:bg-white/[0.07] border border-white/10 hover:border-[#198A00]/50 rounded-xl sm:rounded-2xl p-3.5 sm:p-5 transition-all duration-300 hover:-translate-y-1 hover:shadow-xl cursor-pointer"
                >
                  {/* Product Image Slot */}
                  <div className="relative aspect-[4/3] w-full rounded-xl overflow-hidden bg-black/40 border border-white/5 mb-4">
                    {!isImageBroken && item.image && item.image.trim() !== '' ? (
                      <img
                        src={item.image.trim()}
                        alt={item.title}
                        loading="lazy"
                        referrerPolicy="no-referrer"
                        onError={() => handleImageError(item.id)}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 ease-out"
                      />
                    ) : (
                      /* Zero-broken-image styled fallback container */
                      <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-[#121c15] to-[#0a110c] text-white/70 p-4 text-center">
                        <span className="material-symbols-outlined text-3xl text-[#198A00] mb-2">
                          {item.fallbackIcon || 'checkroom'}
                        </span>
                        <span className="text-xs font-bold uppercase tracking-wider text-white">
                          {item.title}
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Product Meta */}
                  <div className="flex flex-col flex-1 justify-between">
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-[11px] font-semibold text-[#198A00] uppercase tracking-wider">
                          {item.category}
                        </span>
                        {item.price && (
                          <span className="text-xs font-bold text-white/90 font-headline">
                            {item.price}
                          </span>
                        )}
                      </div>
                      <h3 className="font-headline font-bold text-lg sm:text-xl text-white group-hover:text-[#EF7D00] transition-colors leading-tight mb-2">
                        {item.title}
                      </h3>
                      <p className="text-white/60 text-xs sm:text-sm line-clamp-2 leading-relaxed mb-4">
                        {item.subtitle}
                      </p>
                    </div>

                    <div className="pt-3 border-t border-white/10 flex items-center justify-between text-xs font-bold text-white/90">
                      <span className="text-white/50 font-normal">
                        {item.price ? `${item.price} · ` : ''}Available at Sana Mart
                      </span>
                      <span className="inline-flex items-center gap-1 text-[#EF7D00] group-hover:translate-x-0.5 transition-transform">
                        Explore drop →
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Footer Link to All Collections */}
          <div className="relative z-10 mt-8 sm:mt-10 pt-6 border-t border-white/10 flex items-center justify-end text-xs text-white/50">
            <button
              type="button"
              onClick={handleCollectionsAction}
              className="text-[#EF7D00] hover:underline font-semibold cursor-pointer"
            >
              View all Sana Mart collections →
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};
export default IndependencePromoBanner;
