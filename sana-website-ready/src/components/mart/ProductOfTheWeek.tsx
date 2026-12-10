import React, { useState, useMemo, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  ShoppingBag, 
  Heart, 
  Check, 
  Truck, 
  ShieldCheck, 
  ArrowRight, 
  RotateCw,
  MessageCircle,
  Eye
} from 'lucide-react';

export interface ProductProps {
  id: string;
  title: string;
  category: string;
  image: string;
  delay?: number;
  className?: string;
  badge?: string;
  badgeVariant?: 'primary' | 'sale' | 'new';
  colours?: string[];
  sizes?: string[];
  is_active?: boolean;
  sort_order?: number;
}

export interface CartItem {
  id: string;
  cartId: string;
  title: string;
  colour: string;
  size: string;
  image: string;
}

export const DEFAULT_FALLBACK_IMAGE = "";

export const DEFAULT_FEATURED_PRODUCT: ProductProps = {
  id: 'potw-featured-default',
  title: "Altitude Cargo Jeans",
  category: "Bottoms",
  image: DEFAULT_FALLBACK_IMAGE,
  badge: "Featured Drop",
  badgeVariant: "primary",
  colours: ['Black', 'Navy', 'Brown'],
  sizes: ['XS', 'S', 'M', 'L', 'XL']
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

export function getWeeklyProduct(products: ProductProps[]): ProductProps | null {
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

interface ProductOfTheWeekProps {
  products?: ProductProps[];
  initialProducts?: ProductProps[];
  onAddToCart: (item: Omit<CartItem, 'cartId'>) => void;
  wishlist: string[];
  toggleWishlist: (productId: string) => void;
  onClickImage?: (src: string, title?: string) => void;
}

export function ProductOfTheWeek({
  products = [],
  initialProducts = [],
  onAddToCart,
  wishlist = [],
  toggleWishlist,
  onClickImage
}: ProductOfTheWeekProps) {
  // Determine available catalog, ensuring fallback if catalogs are empty
  const catalog = useMemo(() => {
    if (products && products.length > 0) return products;
    if (initialProducts && initialProducts.length > 0) return initialProducts;
    return [DEFAULT_FEATURED_PRODUCT];
  }, [products, initialProducts]);

  // Compute current week and select a deterministic pseudo-random product for the current week
  const weeklyData = useMemo(() => {
    if (!catalog || catalog.length === 0) return null;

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
    const product = getWeeklyProduct(catalog);

    return {
      product: product || DEFAULT_FEATURED_PRODUCT,
      weekNo,
      year,
      daysRemaining
    };
  }, [catalog]);

  const featuredProduct = weeklyData?.product || DEFAULT_FEATURED_PRODUCT;

  // Selected options and image preview state
  const [selectedColour, setSelectedColour] = useState<string>('');
  const [selectedSize, setSelectedSize] = useState<string>('');
  const [addedAnimation, setAddedAnimation] = useState<boolean>(false);
  const [imgSrc, setImgSrc] = useState<string>(featuredProduct.image || DEFAULT_FALLBACK_IMAGE);
  const [imageLoaded, setImageLoaded] = useState<boolean>(false);
  const [imageError, setImageError] = useState<boolean>(false);
  const [fallbackAttempted, setFallbackAttempted] = useState<boolean>(false);

  // Sync default colour, size, and image preview when featured product changes
  useEffect(() => {
    if (featuredProduct) {
      setImgSrc(featuredProduct.image || DEFAULT_FALLBACK_IMAGE);
      setImageLoaded(false);
      setImageError(false);
      setFallbackAttempted(false);

      if (featuredProduct.colours && featuredProduct.colours.length > 0) {
        setSelectedColour(featuredProduct.colours[0]);
      } else {
        setSelectedColour('Standard');
      }

      if (featuredProduct.sizes && featuredProduct.sizes.length > 0) {
        setSelectedSize(featuredProduct.sizes[0]);
      } else {
        setSelectedSize('Standard');
      }
    }
  }, [featuredProduct?.id, featuredProduct?.image]);

  const handleImageError = () => {
    setImageError(true);
    setImageLoaded(true);
  };

  const isWishlisted = wishlist.includes(featuredProduct.id);

  const handleAddToCart = () => {
    onAddToCart({
      id: featuredProduct.id,
      title: featuredProduct.title,
      colour: selectedColour || (featuredProduct.colours?.[0] || 'Standard'),
      size: selectedSize || (featuredProduct.sizes?.[0] || 'Standard'),
      image: (!imageError && imgSrc) ? imgSrc : featuredProduct.image
    });

    setAddedAnimation(true);
    setTimeout(() => {
      setAddedAnimation(false);
    }, 2200);
  };

  const handleWhatsAppOrder = () => {
    const text = `Hi Sana Mart! I would like to order this week's featured Product of the Week:\n\n` +
      `• *Product*: ${featuredProduct.title}\n` +
      `• *Category*: ${featuredProduct.category}\n` +
      `• *Colour*: ${selectedColour || 'Standard'}\n` +
      `• *Size*: ${selectedSize || 'Standard'}\n\n` +
      `Please confirm availability and delivery details in Lusaka.`;

    window.open(`https://wa.me/260762743458?text=${encodeURIComponent(text)}`, '_blank');
  };

  const scrollToCatalog = () => {
    const catalogEl = document.getElementById('catalog');
    if (catalogEl) {
      catalogEl.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <section className="relative z-10 py-16 md:py-24 bg-white text-black overflow-hidden border-t border-black/[0.05]">
      {/* Background Subtle Pattern */}
      <div className="absolute inset-0 bg-[radial-gradient(#00000008_1px,transparent_1px)] [background-size:24px_24px] pointer-events-none" />

      <div className="max-w-[1700px] mx-auto px-5 md:px-8 relative z-10">
        
        {/* Section Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10 md:mb-16">
          <div>
            <h2 className="text-4xl sm:text-5xl md:text-7xl font-headline font-black uppercase tracking-tighter leading-none">
              Product Of <span className="text-primary-accent">The Week.</span>
            </h2>
          </div>

          <div className="max-w-md">
            <p className="text-xs sm:text-sm md:text-base text-black/50 leading-relaxed font-sans">
              Every week, a hand-picked staple from our catalogue takes center stage with instant WhatsApp ordering.
            </p>
          </div>
        </div>

        {/* Feature Layout Card */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 md:gap-14 bg-surface-low border border-black/[0.06] rounded-[2.5rem] p-6 sm:p-10 md:p-14 relative overflow-hidden shadow-[0_20px_60px_rgba(0,0,0,0.03)]">
          
          {/* Left Column: Visual Presentation */}
          <div className="md:col-span-6 flex flex-col justify-center">
            <div className="relative aspect-[4/5] sm:aspect-square md:aspect-[4/5] w-full rounded-[2rem] overflow-hidden bg-surface-mid border border-black/[0.04] group shadow-inner">
              
              {/* Badges on Visual */}
              <div className="absolute top-5 left-5 z-20 flex flex-wrap gap-2">
                <span className="px-4 py-1.5 rounded-full bg-primary-accent text-white text-[10px] font-headline font-black uppercase tracking-[0.2em] shadow-lg">
                  Product of the Week
                </span>
                {featuredProduct.badge && (
                  <span className={`px-3.5 py-1.5 rounded-full text-[10px] font-headline font-black uppercase tracking-[0.2em] shadow-lg ${
                    featuredProduct.badgeVariant === 'sale' ? 'bg-red-500 text-white' :
                    featuredProduct.badgeVariant === 'new' ? 'bg-black text-white' :
                    'bg-white/90 text-black backdrop-blur-md'
                  }`}>
                    {featuredProduct.badge}
                  </span>
                )}
              </div>

              {/* Wishlist Button */}
              <div className="absolute top-5 right-5 z-20">
                <button
                  type="button"
                  onClick={() => toggleWishlist(featuredProduct.id)}
                  aria-label="Save to Wishlist"
                  className={`w-12 h-12 rounded-full ${
                    isWishlisted ? 'bg-black text-white' : 'bg-white/90 text-black hover:bg-white'
                  } backdrop-blur-xl flex items-center justify-center border border-white/60 hover:scale-110 active:scale-95 transition-all duration-300 shadow-md`}
                >
                  <Heart size={20} fill={isWishlisted ? "currentColor" : "none"} />
                </button>
              </div>

              {/* Shimmer skeleton before image loads */}
              {!imageLoaded && !imageError && (
                <div className="absolute inset-0 bg-surface-mid animate-pulse flex items-center justify-center z-10">
                  <div className="w-10 h-10 rounded-full bg-black/5 animate-ping" />
                </div>
              )}

              {/* Error Fallback Card or Live Image */}
              {imageError ? (
                <div className="absolute inset-0 flex flex-col items-center justify-center p-8 text-center bg-gradient-to-b from-surface-low to-surface-mid border border-black/[0.04]">
                  <div className="w-20 h-20 rounded-3xl bg-white border border-black/10 shadow-sm flex items-center justify-center mb-4 text-primary-accent">
                    <ShoppingBag className="w-10 h-10 stroke-[1.5]" />
                  </div>
                  <span className="text-[10px] font-headline font-black uppercase tracking-[0.3em] text-primary-accent mb-1">
                    {featuredProduct.category}
                  </span>
                  <h4 className="text-xl font-headline font-black uppercase tracking-tight text-black max-w-[240px] leading-tight mb-2">
                    {featuredProduct.title}
                  </h4>
                  <span className="text-[10px] font-sans font-semibold text-black/40 uppercase tracking-widest">
                    Sana Mart Drop
                  </span>
                </div>
              ) : (
                <img
                  src={(imgSrc && imgSrc.trim()) ? imgSrc.trim() : DEFAULT_FALLBACK_IMAGE}
                  alt={featuredProduct.title}
                  loading="eager"
                  referrerPolicy="no-referrer"
                  onLoad={() => setImageLoaded(true)}
                  onError={handleImageError}
                  className={`w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-105 ${
                    imageLoaded ? 'opacity-100' : 'opacity-0'
                  }`}
                />
              )}

              {/* Image Click to View Lightbox Overlay */}
              {!imageError && (
                <div 
                  onClick={() => onClickImage?.(imgSrc, featuredProduct.title)}
                  className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors duration-300 flex items-center justify-center cursor-zoom-in"
                >
                  <div className="opacity-0 group-hover:opacity-100 transition-opacity duration-300 px-4 py-2 rounded-full bg-black/70 backdrop-blur-md text-white text-xs font-semibold flex items-center gap-2">
                    <Eye className="w-4 h-4" />
                    <span>Click to zoom</span>
                  </div>
                </div>
              )}

              {/* Category Pill Bottom Left */}
              <div className="absolute bottom-5 left-5 z-20">
                <span className="px-3.5 py-1.5 rounded-full bg-black/60 backdrop-blur-md text-white text-[10px] font-sans font-medium uppercase tracking-wider">
                  Category: {featuredProduct.category}
                </span>
              </div>
            </div>
          </div>

          {/* Right Column: Configuration & Ordering */}
          <div className="md:col-span-6 flex flex-col justify-center">
            
            {/* Supertag & Year/Week */}
            <div className="flex items-center gap-3 mb-4">
              <span className="text-[10px] font-headline font-black uppercase tracking-[0.35em] text-primary-accent">
                Sana Mart Exclusive
              </span>
              <span className="w-1.5 h-1.5 rounded-full bg-black/20" />
              <span className="text-[10px] font-headline font-semibold uppercase tracking-[0.2em] text-black/40">
                Week {weeklyData?.weekNo} • {weeklyData?.year}
              </span>
            </div>

            {/* Product Title */}
            <h3 className="text-3xl sm:text-4xl md:text-5xl font-headline font-black uppercase tracking-tight text-black mb-4 leading-tight">
              {featuredProduct.title}
            </h3>

            {/* Curated Description */}
            <p className="text-black/60 font-sans text-sm sm:text-base leading-relaxed mb-8 max-w-xl">
              Specially spotlighted for this week from our Lusaka catalogue. Designed with precision silhouette cuts and premium-grade materials, engineered for both enduring daily wear and elevated street aesthetics.
            </p>

            {/* Colour / Finish Selector */}
            {featuredProduct.colours && featuredProduct.colours.length > 0 && (
              <div className="mb-6">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-[11px] font-headline font-bold uppercase tracking-[0.25em] text-black/80">
                    Select Colour / Finish
                  </span>
                  <span className="text-xs font-sans font-semibold text-primary-accent">
                    {selectedColour || featuredProduct.colours[0]}
                  </span>
                </div>
                <div className="flex flex-wrap gap-2.5">
                  {featuredProduct.colours.map((col) => {
                    const isSelected = selectedColour === col;
                    return (
                      <button
                        key={col}
                        type="button"
                        onClick={() => setSelectedColour(col)}
                        className={`px-4 py-2.5 rounded-full text-xs font-headline font-bold uppercase tracking-wider transition-all duration-200 border ${
                          isSelected
                            ? 'bg-black text-white border-black shadow-md scale-105'
                            : 'bg-white text-black/70 border-black/10 hover:border-black/30'
                        }`}
                      >
                        {col}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Size Selector */}
            {featuredProduct.sizes && featuredProduct.sizes.length > 0 && (
              <div className="mb-8">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-[11px] font-headline font-bold uppercase tracking-[0.25em] text-black/80">
                    Select Size
                  </span>
                  <span className="text-xs font-sans font-semibold text-primary-accent">
                    {selectedSize || featuredProduct.sizes[0]}
                  </span>
                </div>
                <div className="flex flex-wrap gap-2.5">
                  {featuredProduct.sizes.map((sz) => {
                    const isSelected = selectedSize === sz;
                    return (
                      <button
                        key={sz}
                        type="button"
                        onClick={() => setSelectedSize(sz)}
                        className={`px-4 py-2 rounded-xl text-xs font-headline font-bold uppercase tracking-wider transition-all duration-200 border min-w-[48px] text-center ${
                          isSelected
                            ? 'bg-primary-accent text-white border-primary-accent shadow-md scale-105'
                            : 'bg-white text-black/70 border-black/10 hover:border-black/30'
                        }`}
                      >
                        {sz}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Value Props & Assurance */}
            <div className="grid grid-cols-3 gap-3 p-4 rounded-2xl bg-white border border-black/[0.05] mb-8">
              <div className="flex flex-col items-center text-center gap-1.5 p-1">
                <Truck className="w-4 h-4 text-primary-accent" />
                <span className="text-[10px] font-headline font-bold uppercase tracking-tight text-black/80">Lusaka Delivery</span>
                <span className="text-[9px] text-black/40 font-sans">Fast delivery to you</span>
              </div>
              <div className="flex flex-col items-center text-center gap-1.5 p-1 border-x border-black/[0.06]">
                <ShieldCheck className="w-4 h-4 text-primary-accent" />
                <span className="text-[10px] font-headline font-bold uppercase tracking-tight text-black/80">Verified Quality</span>
                <span className="text-[9px] text-black/40 font-sans">Authentic drop guarantee</span>
              </div>
              <div className="flex flex-col items-center text-center gap-1.5 p-1">
                <RotateCw className="w-4 h-4 text-primary-accent" />
                <span className="text-[10px] font-headline font-bold uppercase tracking-tight text-black/80">Weekly Shift</span>
                <span className="text-[9px] text-black/40 font-sans">Fresh piece every week</span>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-col sm:flex-row gap-3.5 mb-5">
              
              {/* Primary Add to Cart */}
              <motion.button
                whileTap={{ scale: 0.97 }}
                type="button"
                onClick={handleAddToCart}
                className={`flex-1 py-4 px-6 rounded-full font-headline font-black text-xs uppercase tracking-[0.25em] flex items-center justify-center gap-2.5 transition-all duration-300 shadow-xl ${
                  addedAnimation
                    ? 'bg-emerald-600 text-white shadow-emerald-500/20'
                    : 'bg-black text-white hover:bg-primary-accent'
                }`}
              >
                {addedAnimation ? (
                  <>
                    <Check className="w-4 h-4 text-white" />
                    <span>Added To Cart!</span>
                  </>
                ) : (
                  <>
                    <ShoppingBag className="w-4 h-4" />
                    <span>Add To Cart</span>
                  </>
                )}
              </motion.button>

              {/* Order via WhatsApp */}
              <motion.button
                whileTap={{ scale: 0.97 }}
                type="button"
                onClick={handleWhatsAppOrder}
                className="py-4 px-6 rounded-full bg-[#25D366] text-white font-headline font-black text-xs uppercase tracking-[0.2em] flex items-center justify-center gap-2.5 hover:bg-[#20bd5a] transition-all duration-300 shadow-lg shadow-green-500/10"
              >
                <MessageCircle className="w-4 h-4" />
                <span>Order via WhatsApp</span>
              </motion.button>
            </div>

            {/* Secondary Catalog Link */}
            <div className="flex items-center justify-between pt-3 border-t border-black/[0.05]">
              <span className="text-xs text-black/45 font-sans">
                Want to see all current items?
              </span>
              <button
                type="button"
                onClick={scrollToCatalog}
                className="inline-flex items-center gap-1.5 text-xs font-headline font-bold uppercase tracking-wider text-black hover:text-primary-accent transition-colors"
              >
                <span>Browse Full Catalog</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

          </div>

        </div>

      </div>
    </section>
  );
}

export default ProductOfTheWeek;
