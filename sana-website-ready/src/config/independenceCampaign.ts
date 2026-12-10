/**
 * ============================================================================
 * INDEPENDENCE CAMPAIGN CONFIGURATION & SCHEDULING
 * 
 * Zambia Independence Day is celebrated annually on 24 October.
 * Both the Announcement Bar and the Homepage Promo Banner will automatically
 * render ONLY between the configured start and end dates below.
 * Outside this window, both components return null.
 * 
 * You can easily edit `startDate` and `endDate` below.
 * Evaluated strictly in Africa/Lusaka timezone (CAT, UTC+2).
 * ============================================================================
 */
export const INDEPENDENCE_CAMPAIGN_CONFIG = {
  // Start date in Africa/Lusaka time (YYYY-MM-DD, inclusive starting at 00:00:00)
  startDate: '2026-10-01',
  // End date in Africa/Lusaka time (YYYY-MM-DD, inclusive through 23:59:59)
  endDate: '2026-10-25',
  // Target timezone (Central Africa Time, UTC+2)
  timeZone: 'Africa/Lusaka',
};

export const INDEPENDENCE_SESSION_STORAGE_KEY = 'sana_independence_announcement_dismissed';
export const INDEPENDENCE_DAY_MODAL_STORAGE_PREFIX = 'sana_independence_day_modal_seen_';

/**
 * Zambian flag inspired palette constants
 */
export const ZAMBIA_PALETTE = {
  green: '#198A00',
  red: '#DE2010',
  black: '#000000',
  orange: '#EF7D00',
} as const;

/**
 * Evaluates Zambia Independence Day (24 October) in Africa/Lusaka time.
 * Calculates anniversary from 1964 (e.g. 2026 = 62nd).
 * Works for any year without edits.
 */
export function getLusakaIndependenceDayInfo(customDate?: Date) {
  try {
    const now = customDate || new Date();
    const formatter = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Africa/Lusaka',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    });
    const parts = formatter.formatToParts(now);
    const getVal = (type: string) => parts.find(p => p.type === type)?.value || '0';
    const year = parseInt(getVal('year'), 10);
    const month = parseInt(getVal('month'), 10);
    const day = parseInt(getVal('day'), 10);

    const isIndependenceDay = month === 10 && day === 24;
    const anniversary = Math.max(1, year - 1964);

    const getOrdinal = (n: number): string => {
      const v = n % 100;
      return n + (['th', 'st', 'nd', 'rd'][(v - 20) % 10] || ['th', 'st', 'nd', 'rd'][v] || 'th');
    };

    return {
      year,
      month,
      day,
      isIndependenceDay,
      anniversary,
      anniversaryOrdinal: getOrdinal(anniversary),
    };
  } catch (e) {
    console.warn('Error evaluating Lusaka Independence Day:', e);
    const fallbackYear = new Date().getFullYear();
    const fallbackAnniversary = Math.max(1, fallbackYear - 1964);
    return {
      year: fallbackYear,
      month: 10,
      day: 24,
      isIndependenceDay: false,
      anniversary: fallbackAnniversary,
      anniversaryOrdinal: `${fallbackAnniversary}th`,
    };
  }
}

/**
 * Checks if the visitor has already seen the 24 October Independence Day popup for this year.
 * Wrapped in try/catch to safely handle restricted storage environments.
 */
export function hasSeenIndependenceDayModal(year: number): boolean {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return false;
    return window.localStorage.getItem(`${INDEPENDENCE_DAY_MODAL_STORAGE_PREFIX}${year}`) === 'true';
  } catch {
    return false;
  }
}

/**
 * Marks the 24 October Independence Day popup as seen for this year.
 * Wrapped in try/catch.
 */
export function markIndependenceDayModalSeen(year: number): void {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(`${INDEPENDENCE_DAY_MODAL_STORAGE_PREFIX}${year}`, 'true');
    }
  } catch {
    // Graceful fallback
  }
}

/**
 * Evaluates whether the current moment in Africa/Lusaka timezone falls
 * within the configured campaign schedule (1 October – 25 October).
 * 
 * @param config Optional custom configuration for testing or override
 * @param customDate Optional Date object for testing
 * @returns boolean true if current Africa/Lusaka time is within [startDate, endDate]
 */
export function isIndependenceCampaignActive(
  config = INDEPENDENCE_CAMPAIGN_CONFIG,
  customDate?: Date
): boolean {
  try {
    const now = customDate || new Date();

    // Format current timestamp in the target timezone
    const formatter = new Intl.DateTimeFormat('en-CA', {
      timeZone: config.timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    });

    const parts = formatter.formatToParts(now);
    const getVal = (type: string) => parts.find(p => p.type === type)?.value || '00';

    const year = getVal('year');
    const month = getVal('month');
    const day = getVal('day');
    const hour = getVal('hour');
    const minute = getVal('minute');
    const second = getVal('second');

    const currentLusakaIso = `${year}-${month}-${day}T${hour}:${minute}:${second}`;
    const currentYearNum = parseInt(year, 10);

    // Normalize start date to ISO timestamp
    let startIso = config.startDate.trim();
    let endIso = config.endDate.trim();

    // If the year in config is different from current Lusaka year, automatically adapt month-day to current year
    const configStartYear = parseInt(startIso.slice(0, 4), 10);
    if (!isNaN(configStartYear) && configStartYear !== currentYearNum) {
      startIso = `${currentYearNum}${startIso.slice(4)}`;
      endIso = `${currentYearNum}${endIso.slice(4)}`;
    }

    if (!startIso.includes('T')) {
      startIso = `${startIso}T00:00:00`;
    }

    // Normalize end date to ISO timestamp (inclusive through 23:59:59)
    if (!endIso.includes('T')) {
      endIso = `${endIso}T23:59:59`;
    }

    return currentLusakaIso >= startIso && currentLusakaIso <= endIso;
  } catch (error) {
    console.warn('Unable to evaluate Independence Campaign schedule:', error);
    return false;
  }
}

/**
 * Checks if the visitor has dismissed the announcement bar during this session.
 * Wrapped in try/catch to safely handle restricted storage / privacy modes.
 */
export function isAnnouncementDismissed(): boolean {
  try {
    if (typeof window === 'undefined' || !window.sessionStorage) {
      return false;
    }
    return window.sessionStorage.getItem(INDEPENDENCE_SESSION_STORAGE_KEY) === 'true';
  } catch (e) {
    return false;
  }
}

/**
 * Dismisses the announcement bar for the remainder of the visitor's session.
 * Wrapped in try/catch to prevent unhandled storage quota or security errors.
 */
export function dismissAnnouncement(): void {
  try {
    if (typeof window !== 'undefined' && window.sessionStorage) {
      window.sessionStorage.setItem(INDEPENDENCE_SESSION_STORAGE_KEY, 'true');
    }
  } catch (e) {
    // Graceful fallback if sessionStorage is inaccessible
  }
}
