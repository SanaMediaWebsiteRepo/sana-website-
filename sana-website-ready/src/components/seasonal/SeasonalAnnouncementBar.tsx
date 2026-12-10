import React, { useState } from 'react';
import { X, ArrowRight } from 'lucide-react';
import type { SeasonalSectionConfig, SeasonalSectionContent } from '../../config/seasonalSections';

interface SeasonalAnnouncementBarProps {
  section: SeasonalSectionConfig;
  content: SeasonalSectionContent;
  onNavigateToSection?: (key: string) => void;
  className?: string;
  isPreview?: boolean;
}

export const SeasonalAnnouncementBar: React.FC<SeasonalAnnouncementBarProps> = ({
  section,
  content,
  onNavigateToSection,
  className = '',
  isPreview = false
}) => {
  const storageKey = `sana_seasonal_bar_${section.key}`;

  const [dismissed, setDismissed] = useState<boolean>(() => {
    if (isPreview) return false;
    try {
      return sessionStorage.getItem(storageKey) === 'true';
    } catch {
      return false;
    }
  });

  if (dismissed && !isPreview) return null;

  const handleDismiss = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    try {
      sessionStorage.setItem(storageKey, 'true');
    } catch { /* ignore */ }
    setDismissed(true);
  };

  const handleClick = (e: React.MouseEvent) => {
    e.preventDefault();
    if (onNavigateToSection) {
      onNavigateToSection(section.key);
    } else {
      const el = document.getElementById('catalogue') || document.getElementById('products');
      if (el) el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const { accent } = section;

  return (
    <aside
      role="banner"
      aria-label={`${section.label} Announcement`}
      className={`relative w-full z-40 text-white select-none border-b border-white/10 transition-all duration-300 ${className}`}
      style={{
        background: accent.bgGradient || '#000000',
        minHeight: '38px'
      }}
    >
      {/* Accent top stripe */}
      <div 
        className="w-full h-[2px]" 
        style={{
          background: `linear-gradient(90deg, ${accent.primary} 0%, ${accent.secondary || accent.primary} 100%)`
        }} 
        aria-hidden="true" 
      />

      <div className="max-w-7xl mx-auto px-3 sm:px-6 py-2 flex items-center justify-between gap-2 text-[11px] sm:text-xs md:text-[13px] leading-tight">
        {/* Clickable Announcement Message */}
        <div
          onClick={handleClick}
          className="flex-1 flex items-center justify-center sm:justify-start gap-2 cursor-pointer group flex-wrap sm:flex-nowrap"
        >
          <span 
            className="font-black uppercase tracking-wider text-[9px] sm:text-[10px] px-2 py-0.5 rounded-full shrink-0 border"
            style={{
              borderColor: accent.borderAccent,
              color: accent.textAccent,
              backgroundColor: 'rgba(0, 0, 0, 0.4)'
            }}
          >
            {section.shortLabel}
          </span>

          <span className="font-semibold text-neutral-200 group-hover:text-white transition-colors truncate max-w-[200px] sm:max-w-md md:max-w-none">
            {content.announcementBarText || `${section.label} is live at Sana Mart!`}
          </span>

          <span 
            className="hidden md:inline-flex items-center gap-1 font-headline font-bold text-[11px] uppercase tracking-wider ml-1 group-hover:translate-x-0.5 transition-transform"
            style={{ color: accent.textAccent }}
          >
            <span>{content.announcementCtaText || 'Explore Drop'}</span>
            <ArrowRight size={12} />
          </span>
        </div>

        {/* Dismiss Button */}
        <button
          onClick={handleDismiss}
          type="button"
          aria-label="Dismiss banner"
          className="p-1 rounded-full text-white/60 hover:text-white hover:bg-white/10 transition-colors shrink-0 cursor-pointer"
        >
          <X size={14} />
        </button>
      </div>
    </aside>
  );
};
