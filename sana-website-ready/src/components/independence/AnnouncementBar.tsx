import React, { useState, useEffect } from 'react';
import { X } from 'lucide-react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  INDEPENDENCE_CAMPAIGN_CONFIG,
  isIndependenceCampaignActive,
  isAnnouncementDismissed,
  dismissAnnouncement,
  ZAMBIA_PALETTE
} from '../../config/independenceCampaign';

// Re-export campaign config at the top so it is immediately visible & editable
export { INDEPENDENCE_CAMPAIGN_CONFIG };

interface AnnouncementBarProps {
  onDismissChange?: (dismissed: boolean) => void;
  className?: string;
  forceVisible?: boolean;
  text?: string;
  ctaText?: string;
}

export const AnnouncementBar: React.FC<AnnouncementBarProps> = ({
  onDismissChange,
  className = '',
  forceVisible,
  text,
  ctaText
}) => {
  const navigate = useNavigate();
  const location = useLocation();

  const isPreview = typeof window !== 'undefined' && 
    (new URLSearchParams(window.location.search).get('preview') === 'independence' ||
     new URLSearchParams(window.location.search).get('previewIndependence') === '1');

  // Initialize dismissed state synchronously from sessionStorage
  const [dismissed, setDismissed] = useState<boolean>(() => {
    if (isPreview) return false;
    return isAnnouncementDismissed();
  });

  const [isActive, setIsActive] = useState<boolean>(() => {
    if (forceVisible !== undefined) return forceVisible || isPreview;
    return isIndependenceCampaignActive() || isPreview;
  });

  useEffect(() => {
    if (forceVisible !== undefined) {
      setIsActive(forceVisible || isPreview);
    } else {
      setIsActive(isIndependenceCampaignActive() || isPreview);
    }
  }, [forceVisible, isPreview]);

  const handleDismiss = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    dismissAnnouncement();
    setDismissed(true);
    if (onDismissChange) {
      onDismissChange(true);
    }
  };

  const handleNavigateToMart = (e: React.MouseEvent) => {
    e.preventDefault();
    if (location.pathname.startsWith('/mart')) {
      // If already on Sana Mart, smoothly scroll to products or catalogue
      const target = document.getElementById('products') || document.getElementById('catalogue') || document.querySelector('section');
      if (target) {
        target.scrollIntoView({ behavior: 'smooth' });
      } else {
        window.scrollTo({ top: 400, behavior: 'smooth' });
      }
    } else {
      navigate('/mart');
    }
  };

  // If outside active campaign dates or previously dismissed by visitor in this session, do not render
  if (!isActive || dismissed) {
    return null;
  }

  return (
    <aside
      role="banner"
      aria-label="Zambia Independence Merch Announcement"
      className={`relative w-full z-50 bg-[#09110a] text-white select-none border-b border-white/5 transition-all duration-300 ${className}`}
      style={{ minHeight: '36px' }}
    >
      {/* Subtle Zambian Flag Tricolor Accent Line (Green, Red, Black, Orange) */}
      <div
        className="w-full h-[2px] opacity-90"
        style={{
          background: `linear-gradient(90deg, 
            ${ZAMBIA_PALETTE.green} 0%, 
            ${ZAMBIA_PALETTE.green} 68%, 
            ${ZAMBIA_PALETTE.red} 68%, 
            ${ZAMBIA_PALETTE.red} 78%, 
            ${ZAMBIA_PALETTE.black} 78%, 
            ${ZAMBIA_PALETTE.black} 88%, 
            ${ZAMBIA_PALETTE.orange} 88%, 
            ${ZAMBIA_PALETTE.orange} 100%
          )`
        }}
        aria-hidden="true"
      />

      <div className="max-w-7xl mx-auto px-2.5 sm:px-6 py-1.5 sm:py-2 flex items-center justify-between gap-1.5 sm:gap-2 text-[11px] sm:text-xs md:text-[13px] leading-tight">
        {/* Clickable Announcement Message */}
        <div
          onClick={handleNavigateToMart}
          className="flex-1 flex items-center justify-center text-center cursor-pointer group py-0.5 focus:outline-none"
          tabIndex={0}
          role="link"
          aria-label="Independence Merch is on sale. Shop now at Sana Mart"
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              handleNavigateToMart(e as any);
            }
          }}
        >
          <p className="flex flex-wrap items-center justify-center gap-x-1.5 gap-y-0.5 tracking-tight font-medium text-white/95">
            {text ? (
              <span>{text}</span>
            ) : (
              <>
                <span>Independence Merch is on sale!</span>
                <span className="hidden sm:inline text-white/80">Branded tees, caps, mugs & more.</span>
              </>
            )}
            <span
              className="inline-flex items-center font-bold text-[#EF7D00] group-hover:underline underline-offset-2 transition-all whitespace-nowrap ml-1"
              style={{ color: ZAMBIA_PALETTE.orange }}
            >
              {ctaText || 'Shop now at Sana Mart →'}
            </span>
          </p>
        </div>

        {/* Accessible, keyboard-focusable dismiss button */}
        <button
          type="button"
          onClick={handleDismiss}
          aria-label="Dismiss announcement"
          className="p-1 sm:p-1.5 rounded-full text-white/70 hover:text-white hover:bg-white/10 active:scale-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#EF7D00] transition-colors shrink-0 cursor-pointer"
        >
          <X size={15} aria-hidden="true" />
        </button>
      </div>
    </aside>
  );
};
export default AnnouncementBar;
