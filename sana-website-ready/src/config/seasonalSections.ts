import { DEFAULT_INDEPENDENCE_MERCH_ITEMS } from '../components/independence/IndependencePromoBanner';

export type SeasonalSectionKey = 
  | 'independence'
  | 'christmas'
  | 'black_friday'
  | 'new_year'
  | 'year_end_hampers'
  | 'school_calendars'
  | 'company_calendars';

export interface SeasonalItem {
  id: string;
  title: string;
  subtitle?: string;
  description: string;
  price?: string; // in Kwacha e.g. "K350"
  wasPrice?: string; // for hampers / sale items e.g. "K500"
  image: string;
  category?: string;
  badge?: string;
  badgeVariant?: 'primary' | 'sale' | 'new';
  sizes?: string[];
  colours?: string[];
  isQuoteBased?: boolean;
}

export interface SeasonalSectionContent {
  headline: string;
  subtitle: string;
  announcementBarText: string;
  announcementCtaText?: string;
  countdownDate?: string; // e.g. for Black Friday countdown
  items: SeasonalItem[];
}

export interface SeasonalSectionConfig {
  key: SeasonalSectionKey;
  label: string;
  shortLabel: string;
  defaultVisible: boolean;
  accent: {
    primary: string;
    secondary: string;
    bgGradient: string;
    textAccent: string;
    borderAccent: string;
  };
  isQuoteBased?: boolean; // For calendars
  defaultContent: SeasonalSectionContent;
}

// Crisp inline SVGs for zero external network dependency & pristine rendering
export const SEASONAL_PLACEHOLDER_SVGS = {
  christmasGift: `data:image/svg+xml;utf8,${encodeURIComponent(`
    <svg xmlns="http://www.w3.org/2000/svg" width="600" height="450" viewBox="0 0 600 450">
      <defs>
        <linearGradient id="g1" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#0c2e1b"/>
          <stop offset="100%" stop-color="#05140b"/>
        </linearGradient>
        <linearGradient id="ribbon" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stop-color="#e11d48"/>
          <stop offset="100%" stop-color="#be123c"/>
        </linearGradient>
      </defs>
      <rect width="600" height="450" fill="url(#g1)"/>
      <circle cx="300" cy="225" r="160" fill="#166534" opacity="0.15"/>
      <rect x="180" y="160" width="240" height="190" rx="16" fill="#14532d" stroke="#22c55e" stroke-width="2"/>
      <rect x="285" y="160" width="30" height="190" fill="url(#ribbon)"/>
      <rect x="180" y="240" width="240" height="30" fill="url(#ribbon)"/>
      <path d="M 300 160 C 270 110 210 130 240 160 Z" fill="#e11d48"/>
      <path d="M 300 160 C 330 110 390 130 360 160 Z" fill="#e11d48"/>
      <circle cx="300" cy="160" r="12" fill="#fbbf24"/>
      <text x="300" y="390" font-family="system-ui, sans-serif" font-weight="900" font-size="20" fill="#ffffff" text-anchor="middle" letter-spacing="3">CHRISTMAS GIFT DROP</text>
    </svg>
  `)}`,
  christmasMug: `data:image/svg+xml;utf8,${encodeURIComponent(`
    <svg xmlns="http://www.w3.org/2000/svg" width="600" height="450" viewBox="0 0 600 450">
      <defs>
        <linearGradient id="gMug" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#14532d"/>
          <stop offset="100%" stop-color="#022c22"/>
        </linearGradient>
      </defs>
      <rect width="600" height="450" fill="#091c12"/>
      <circle cx="300" cy="210" r="140" fill="#166534" opacity="0.2"/>
      <rect x="220" y="150" width="160" height="170" rx="20" fill="url(#gMug)" stroke="#4ade80" stroke-width="2"/>
      <path d="M 380 180 C 430 180 430 290 380 290" fill="none" stroke="#4ade80" stroke-width="14" stroke-linecap="round"/>
      <circle cx="300" cy="225" r="28" fill="#e11d48"/>
      <path d="M 292 225 L 308 225 M 300 217 L 300 233" stroke="#ffffff" stroke-width="4" stroke-linecap="round"/>
      <text x="300" y="380" font-family="system-ui, sans-serif" font-weight="900" font-size="20" fill="#ffffff" text-anchor="middle" letter-spacing="3">FESTIVE CERAMIC MUG</text>
    </svg>
  `)}`,
  blackFridayTee: `data:image/svg+xml;utf8,${encodeURIComponent(`
    <svg xmlns="http://www.w3.org/2000/svg" width="600" height="450" viewBox="0 0 600 450">
      <rect width="600" height="450" fill="#080808"/>
      <circle cx="300" cy="225" r="180" fill="#ff1493" opacity="0.12"/>
      <path d="M 220 120 L 260 160 L 340 160 L 380 120 L 440 170 L 390 220 L 380 340 L 220 340 L 210 220 L 160 170 Z" fill="#171717" stroke="#ff1493" stroke-width="3"/>
      <text x="300" y="240" font-family="system-ui, sans-serif" font-weight="900" font-size="32" fill="#ff1493" text-anchor="middle" letter-spacing="2">BF-50%</text>
      <text x="300" y="390" font-family="system-ui, sans-serif" font-weight="900" font-size="20" fill="#ffffff" text-anchor="middle" letter-spacing="3">LIMITED BLACK TEE</text>
    </svg>
  `)}`,
  blackFridayAudio: `data:image/svg+xml;utf8,${encodeURIComponent(`
    <svg xmlns="http://www.w3.org/2000/svg" width="600" height="450" viewBox="0 0 600 450">
      <rect width="600" height="450" fill="#0a0a0a"/>
      <circle cx="300" cy="210" r="120" fill="none" stroke="#ff1493" stroke-width="12"/>
      <rect x="180" y="190" width="50" height="80" rx="16" fill="#ff1493"/>
      <rect x="370" y="190" width="50" height="80" rx="16" fill="#ff1493"/>
      <text x="300" y="380" font-family="system-ui, sans-serif" font-weight="900" font-size="20" fill="#ffffff" text-anchor="middle" letter-spacing="3">WIRELESS AUDIO DROP</text>
    </svg>
  `)}`,
  newYearPlanner: `data:image/svg+xml;utf8,${encodeURIComponent(`
    <svg xmlns="http://www.w3.org/2000/svg" width="600" height="450" viewBox="0 0 600 450">
      <rect width="600" height="450" fill="#0d0d0d"/>
      <circle cx="300" cy="225" r="160" fill="#eab308" opacity="0.1"/>
      <rect x="210" y="120" width="180" height="230" rx="12" fill="#1a1a1a" stroke="#eab308" stroke-width="3"/>
      <line x1="240" y1="120" x2="240" y2="350" stroke="#ca8a04" stroke-width="4"/>
      <text x="310" y="210" font-family="system-ui, sans-serif" font-weight="900" font-size="34" fill="#facc15" text-anchor="middle">2027</text>
      <text x="310" y="245" font-family="system-ui, sans-serif" font-weight="700" font-size="14" fill="#a3a3a3" text-anchor="middle" letter-spacing="2">PLANNER</text>
      <text x="300" y="395" font-family="system-ui, sans-serif" font-weight="900" font-size="20" fill="#ffffff" text-anchor="middle" letter-spacing="3">EXECUTIVE PLANNER</text>
    </svg>
  `)}`,
  newYearHoodie: `data:image/svg+xml;utf8,${encodeURIComponent(`
    <svg xmlns="http://www.w3.org/2000/svg" width="600" height="450" viewBox="0 0 600 450">
      <rect width="600" height="450" fill="#0f0f0f"/>
      <path d="M 230 140 L 260 170 L 340 170 L 370 140 L 450 190 L 400 240 L 380 340 L 220 340 L 200 240 L 150 190 Z" fill="#262626" stroke="#ca8a04" stroke-width="2"/>
      <circle cx="300" cy="140" r="30" fill="none" stroke="#eab308" stroke-width="3"/>
      <text x="300" y="390" font-family="system-ui, sans-serif" font-weight="900" font-size="20" fill="#ffffff" text-anchor="middle" letter-spacing="3">NEW YEAR HOODIE</text>
    </svg>
  `)}`,
  hamperCorporate: `data:image/svg+xml;utf8,${encodeURIComponent(`
    <svg xmlns="http://www.w3.org/2000/svg" width="600" height="450" viewBox="0 0 600 450">
      <defs>
        <linearGradient id="bgHamp" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#450a0a"/>
          <stop offset="100%" stop-color="#1c0404"/>
        </linearGradient>
      </defs>
      <rect width="600" height="450" fill="url(#bgHamp)"/>
      <path d="M 180 230 L 420 230 L 390 350 L 210 350 Z" fill="#78350f" stroke="#d97706" stroke-width="3"/>
      <rect x="230" y="160" width="40" height="100" rx="6" fill="#fef08a" stroke="#ca8a04" stroke-width="2"/>
      <rect x="290" y="140" width="45" height="120" rx="8" fill="#b91c1c" stroke="#f87171" stroke-width="2"/>
      <rect x="350" y="170" width="35" height="90" rx="6" fill="#fbbf24" stroke="#d97706" stroke-width="2"/>
      <text x="300" y="400" font-family="system-ui, sans-serif" font-weight="900" font-size="20" fill="#fef3c7" text-anchor="middle" letter-spacing="3">EXECUTIVE HAMPER</text>
    </svg>
  `)}`,
  hamperFamily: `data:image/svg+xml;utf8,${encodeURIComponent(`
    <svg xmlns="http://www.w3.org/2000/svg" width="600" height="450" viewBox="0 0 600 450">
      <rect width="600" height="450" fill="#2d0a0a"/>
      <ellipse cx="300" cy="280" rx="140" ry="60" fill="#92400e" stroke="#f59e0b" stroke-width="3"/>
      <circle cx="270" cy="230" r="30" fill="#ef4444"/>
      <circle cx="330" cy="220" r="34" fill="#f59e0b"/>
      <rect x="280" y="150" width="40" height="90" rx="6" fill="#dc2626"/>
      <text x="300" y="390" font-family="system-ui, sans-serif" font-weight="900" font-size="20" fill="#fef3c7" text-anchor="middle" letter-spacing="3">FAMILY CELEBRATION HAMPER</text>
    </svg>
  `)}`,
  schoolCalendarWall: `data:image/svg+xml;utf8,${encodeURIComponent(`
    <svg xmlns="http://www.w3.org/2000/svg" width="600" height="450" viewBox="0 0 600 450">
      <rect width="600" height="450" fill="#0f172a"/>
      <rect x="180" y="90" width="240" height="270" rx="8" fill="#ffffff" stroke="#FF5C2F" stroke-width="3"/>
      <rect x="180" y="90" width="240" height="55" rx="8" fill="#FF5C2F"/>
      <text x="300" y="125" font-family="system-ui, sans-serif" font-weight="900" font-size="16" fill="#ffffff" text-anchor="middle" letter-spacing="2">SCHOOL CALENDAR 2027</text>
      <circle cx="210" cy="180" r="14" fill="#0f172a" opacity="0.1"/>
      <circle cx="250" cy="180" r="14" fill="#0f172a" opacity="0.1"/>
      <circle cx="290" cy="180" r="14" fill="#0f172a" opacity="0.1"/>
      <circle cx="330" cy="180" r="14" fill="#0f172a" opacity="0.1"/>
      <circle cx="370" cy="180" r="14" fill="#0f172a" opacity="0.1"/>
      <text x="300" y="405" font-family="system-ui, sans-serif" font-weight="900" font-size="19" fill="#ffffff" text-anchor="middle" letter-spacing="3">A3 TERM WALL CALENDAR</text>
    </svg>
  `)}`,
  schoolCalendarDesk: `data:image/svg+xml;utf8,${encodeURIComponent(`
    <svg xmlns="http://www.w3.org/2000/svg" width="600" height="450" viewBox="0 0 600 450">
      <rect width="600" height="450" fill="#111827"/>
      <polygon points="170,290 240,140 360,140 430,290" fill="#f8fafc" stroke="#FF5C2F" stroke-width="3"/>
      <line x1="220" y1="140" x2="220" y2="120" stroke="#94a3b8" stroke-width="4"/>
      <line x1="260" y1="140" x2="260" y2="120" stroke="#94a3b8" stroke-width="4"/>
      <line x1="300" y1="140" x2="300" y2="120" stroke="#94a3b8" stroke-width="4"/>
      <line x1="340" y1="140" x2="340" y2="120" stroke="#94a3b8" stroke-width="4"/>
      <rect x="220" y="170" width="160" height="30" fill="#FF5C2F" rx="4"/>
      <text x="300" y="190" font-family="system-ui, sans-serif" font-weight="800" font-size="12" fill="#ffffff" text-anchor="middle">ACADEMIC 2027</text>
      <text x="300" y="380" font-family="system-ui, sans-serif" font-weight="900" font-size="19" fill="#ffffff" text-anchor="middle" letter-spacing="3">DESK TENT CALENDAR</text>
    </svg>
  `)}`,
  companyCalendarWall: `data:image/svg+xml;utf8,${encodeURIComponent(`
    <svg xmlns="http://www.w3.org/2000/svg" width="600" height="450" viewBox="0 0 600 450">
      <rect width="600" height="450" fill="#090d16"/>
      <rect x="160" y="110" width="280" height="230" rx="6" fill="#1e293b" stroke="#38bdf8" stroke-width="2"/>
      <rect x="160" y="110" width="280" height="50" rx="6" fill="#0f172a"/>
      <text x="300" y="142" font-family="system-ui, sans-serif" font-weight="900" font-size="15" fill="#38bdf8" text-anchor="middle" letter-spacing="2">CORPORATE 14-PAGE</text>
      <circle cx="300" cy="95" r="7" fill="#94a3b8"/>
      <text x="300" y="395" font-family="system-ui, sans-serif" font-weight="900" font-size="19" fill="#ffffff" text-anchor="middle" letter-spacing="3">EXECUTIVE WALL CALENDAR</text>
    </svg>
  `)}`,
  companyCalendarDesk: `data:image/svg+xml;utf8,${encodeURIComponent(`
    <svg xmlns="http://www.w3.org/2000/svg" width="600" height="450" viewBox="0 0 600 450">
      <rect width="600" height="450" fill="#0b0f19"/>
      <polygon points="190,280 250,150 350,150 410,280" fill="#1e293b" stroke="#FF5C2F" stroke-width="3"/>
      <rect x="235" y="175" width="130" height="28" fill="#FF5C2F" rx="4"/>
      <text x="300" y="194" font-family="system-ui, sans-serif" font-weight="800" font-size="11" fill="#ffffff" text-anchor="middle">EXECUTIVE 2027</text>
      <text x="300" y="380" font-family="system-ui, sans-serif" font-weight="900" font-size="19" fill="#ffffff" text-anchor="middle" letter-spacing="3">TRI-FOLD DESK CALENDAR</text>
    </svg>
  `)}`
};

export const SEASONAL_REGISTRY: Record<SeasonalSectionKey, SeasonalSectionConfig> = {
  independence: {
    key: 'independence',
    label: 'Independence',
    shortLabel: '24 Oct Drop',
    defaultVisible: false,
    accent: {
      primary: '#198A00',
      secondary: '#EF7D00',
      bgGradient: 'linear-gradient(135deg, #09120a 0%, #030804 100%)',
      textAccent: '#198A00',
      borderAccent: 'rgba(25, 138, 0, 0.35)'
    },
    defaultContent: {
      headline: 'Wear Your Independence',
      subtitle: "Celebrate Zambia's Independence with exclusive limited-edition branded tees, embroidered caps, and executive ceramic mugs — proudly crafted by Sana.",
      announcementBarText: 'Independence Merch is on sale! Branded tees, caps, mugs & more.',
      announcementCtaText: 'Shop now at Sana Mart →',
      items: DEFAULT_INDEPENDENCE_MERCH_ITEMS.map(item => ({
        id: item.id,
        title: item.title,
        description: item.subtitle,
        price: item.price || 'K250',
        image: item.image,
        category: 'Independence',
        badge: '24 Oct',
        badgeVariant: 'new'
      }))
    }
  },

  christmas: {
    key: 'christmas',
    label: 'Christmas',
    shortLabel: 'Christmas',
    defaultVisible: false,
    accent: {
      primary: '#15803d',
      secondary: '#dc2626',
      bgGradient: 'linear-gradient(135deg, #052e16 0%, #1e1b4b 50%, #450a0a 100%)',
      textAccent: '#22c55e',
      borderAccent: 'rgba(34, 197, 94, 0.35)'
    },
    defaultContent: {
      headline: 'Christmas at Sana Mart',
      subtitle: 'Festive wardrobe pieces, thoughtful custom gifts, and curated seasonal packages designed for Lusaka celebrations.',
      announcementBarText: 'Christmas Season is here! Curated gifts, holiday drops & festive specials.',
      announcementCtaText: 'Explore Christmas Drop →',
      items: [
        {
          id: 'p-seasonal-christmas-1',
          title: 'Holiday Gift Box Edition',
          description: 'Deluxe curated festive box with custom holiday trim and personalized greetings card.',
          price: 'K450',
          image: SEASONAL_PLACEHOLDER_SVGS.christmasGift,
          category: 'Christmas',
          badge: 'Festive',
          badgeVariant: 'primary'
        },
        {
          id: 'p-seasonal-christmas-2',
          title: 'Festive Celebration Ceramic Mug',
          description: 'Holiday green ceramic coffee mug with gold emblem and festive rim finish.',
          price: 'K150',
          image: SEASONAL_PLACEHOLDER_SVGS.christmasMug,
          category: 'Christmas',
          badge: 'Gift Pick',
          badgeVariant: 'sale'
        }
      ]
    }
  },

  black_friday: {
    key: 'black_friday',
    label: 'Black Friday',
    shortLabel: 'Black Friday',
    defaultVisible: false,
    accent: {
      primary: '#ff1493',
      secondary: '#0a0a0a',
      bgGradient: 'linear-gradient(135deg, #09090b 0%, #18181b 50%, #000000 100%)',
      textAccent: '#ff1493',
      borderAccent: 'rgba(255, 20, 147, 0.45)'
    },
    defaultContent: {
      headline: 'Black Friday Deals',
      subtitle: 'Limited-time drops with deep price cuts across street apparel, winter pieces, and high-performance audio.',
      announcementBarText: 'BLACK FRIDAY DEALS: Limited stock markdowns across best sellers!',
      announcementCtaText: 'Shop Black Friday →',
      countdownDate: '2026-11-27T23:59:59',
      items: [
        {
          id: 'p-seasonal-black_friday-1',
          title: 'Black Friday Commemorative Heavy Tee',
          description: '280gsm heavyweight luxury cotton with hot-pink screenprint and relaxed boxy drape.',
          price: 'K190',
          wasPrice: 'K350',
          image: SEASONAL_PLACEHOLDER_SVGS.blackFridayTee,
          category: 'Black Friday',
          badge: '50% OFF',
          badgeVariant: 'sale'
        },
        {
          id: 'p-seasonal-black_friday-2',
          title: 'Sonic Black Pods Wireless',
          description: 'Matte black noise-cancelling earphones with deep bass and 30-hour battery life.',
          price: 'K320',
          wasPrice: 'K600',
          image: SEASONAL_PLACEHOLDER_SVGS.blackFridayAudio,
          category: 'Black Friday',
          badge: 'DEAL',
          badgeVariant: 'sale'
        }
      ]
    }
  },

  new_year: {
    key: 'new_year',
    label: 'New Year',
    shortLabel: 'New Year',
    defaultVisible: false,
    accent: {
      primary: '#eab308',
      secondary: '#000000',
      bgGradient: 'linear-gradient(135deg, #18181b 0%, #09090b 100%)',
      textAccent: '#facc15',
      borderAccent: 'rgba(234, 179, 8, 0.35)'
    },
    defaultContent: {
      headline: 'New Year, New Look',
      subtitle: 'Kickstart the upcoming year with elevated styling essentials, curated organizers, and statement outerwear.',
      announcementBarText: 'New Year, New Look — Fresh drops to begin the season in style.',
      announcementCtaText: 'View New Year Drops →',
      items: [
        {
          id: 'p-seasonal-new_year-1',
          title: '2027 Executive Planner & Journal',
          description: 'Gold-foil embossed hardcover weekly and monthly planner crafted for ambitious goals.',
          price: 'K220',
          image: SEASONAL_PLACEHOLDER_SVGS.newYearPlanner,
          category: 'New Year',
          badge: '2027 Edition',
          badgeVariant: 'primary'
        },
        {
          id: 'p-seasonal-new_year-2',
          title: 'Fresh Start Heavyweight Hoodie',
          description: 'Signature drop-shoulder pullover tailored for everyday comfort in premium brushed cotton.',
          price: 'K420',
          image: SEASONAL_PLACEHOLDER_SVGS.newYearHoodie,
          category: 'New Year',
          badge: 'New Season',
          badgeVariant: 'new'
        }
      ]
    }
  },

  year_end_hampers: {
    key: 'year_end_hampers',
    label: 'End of Year Hampers',
    shortLabel: 'Hampers',
    defaultVisible: false,
    accent: {
      primary: '#b91c1c',
      secondary: '#fef3c7',
      bgGradient: 'linear-gradient(135deg, #3f0909 0%, #1f0404 100%)',
      textAccent: '#fca5a5',
      borderAccent: 'rgba(239, 68, 68, 0.35)'
    },
    defaultContent: {
      headline: 'End of Year Hamper Sale',
      subtitle: 'Luxury bespoke corporate gift hampers, artisan sweets, and festive baskets for team appreciation and family joy.',
      announcementBarText: 'End of Year Hamper Sale now live — Corporate & family baskets available.',
      announcementCtaText: 'Shop Hampers →',
      items: [
        {
          id: 'p-seasonal-year_end_hampers-1',
          title: 'Executive Corporate Hamper Basket',
          description: 'Premium curated basket with sparkling cider, artisanal chocolates, ceramic keepsake, and customized greeting tag.',
          price: 'K850',
          wasPrice: 'K1,050',
          image: SEASONAL_PLACEHOLDER_SVGS.hamperCorporate,
          category: 'End of Year Hampers',
          badge: 'Save K200',
          badgeVariant: 'sale'
        },
        {
          id: 'p-seasonal-year_end_hampers-2',
          title: 'Family Celebration Hamper',
          description: 'Packed with family treats, biscuits, preserves, seasonal confectionary, and celebratory snacks.',
          price: 'K550',
          wasPrice: 'K680',
          image: SEASONAL_PLACEHOLDER_SVGS.hamperFamily,
          category: 'End of Year Hampers',
          badge: 'Family Pick',
          badgeVariant: 'primary'
        }
      ]
    }
  },

  school_calendars: {
    key: 'school_calendars',
    label: 'School Calendars',
    shortLabel: 'School Calendars',
    defaultVisible: false,
    isQuoteBased: true,
    accent: {
      primary: '#FF5C2F',
      secondary: '#0f172a',
      bgGradient: 'linear-gradient(135deg, #090e17 0%, #030712 100%)',
      textAccent: '#FF5C2F',
      borderAccent: 'rgba(255, 92, 47, 0.35)'
    },
    defaultContent: {
      headline: 'Custom School Calendars',
      subtitle: 'High-quality term wall calendars, desk planners, and student handbooks tailored for schools and academies across Zambia.',
      announcementBarText: 'Now booking 2027 School Calendar orders — Custom school branding & bulk discounts.',
      announcementCtaText: 'Request School Quote →',
      items: [
        {
          id: 'p-seasonal-school_calendars-1',
          title: 'A3 Term Wall Calendar',
          description: 'Single or double-sided 250gsm gloss card customized with term dates, crest, and school highlights.',
          image: SEASONAL_PLACEHOLDER_SVGS.schoolCalendarWall,
          category: 'School Calendars',
          badge: 'Quote Based'
        },
        {
          id: 'p-seasonal-school_calendars-2',
          title: 'Desk Tent Academic Calendar',
          description: 'Sturdy triangular free-standing desk calendar with 12 tear-off or wire-bound monthly academic sheets.',
          image: SEASONAL_PLACEHOLDER_SVGS.schoolCalendarDesk,
          category: 'School Calendars',
          badge: 'Quote Based'
        }
      ]
    }
  },

  company_calendars: {
    key: 'company_calendars',
    label: 'Company Calendars',
    shortLabel: 'Company Calendars',
    defaultVisible: false,
    isQuoteBased: true,
    accent: {
      primary: '#0284c7',
      secondary: '#0f172a',
      bgGradient: 'linear-gradient(135deg, #030712 0%, #082f49 100%)',
      textAccent: '#38bdf8',
      borderAccent: 'rgba(56, 189, 248, 0.35)'
    },
    defaultContent: {
      headline: 'Executive Corporate Calendars',
      subtitle: 'Keep your brand in front of clients 365 days a year with high-impact desk, wall, and tri-fold corporate calendars.',
      announcementBarText: 'Corporate 2027 Calendars open for booking — Professional corporate branding.',
      announcementCtaText: 'Get Corporate Quote →',
      items: [
        {
          id: 'p-seasonal-company_calendars-1',
          title: 'Executive 14-Page Wall Calendar',
          description: 'A2 or A3 landscape wire-o bound calendar with UV spot gloss, heavy backboard, and customized corporate layouts.',
          image: SEASONAL_PLACEHOLDER_SVGS.companyCalendarWall,
          category: 'Company Calendars',
          badge: 'Corporate'
        },
        {
          id: 'p-seasonal-company_calendars-2',
          title: 'Tri-Fold Executive Desk Calendar',
          description: 'Heavyweight matte or gloss laminated desktop tent calendar with full custom company branding.',
          image: SEASONAL_PLACEHOLDER_SVGS.companyCalendarDesk,
          category: 'Company Calendars',
          badge: 'Desk Stand'
        }
      ]
    }
  }
};

export const SEASONAL_SECTION_KEYS: SeasonalSectionKey[] = [
  'independence',
  'christmas',
  'black_friday',
  'new_year',
  'year_end_hampers',
  'school_calendars',
  'company_calendars'
];

export const DEFAULT_SEASONAL_FLAGS: Record<SeasonalSectionKey, boolean> = {
  independence: false,
  christmas: false,
  black_friday: false,
  new_year: false,
  year_end_hampers: false,
  school_calendars: false,
  company_calendars: false
};
