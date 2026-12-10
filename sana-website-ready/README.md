# Sana Media & Sana Mart

**Designed and Created by Mupenda Chama**

A high-performance web platform combining a modern digital marketing agency experience (**Sana Media Marketing**) and an editorial e-commerce marketplace (**Sana Mart**) based in Lusaka, Zambia.

---

## Overview

- **Sana Media Marketing**: Interactive agency showcase featuring growth metrics, brand identity services, interactive 3D elements, client testimonials, and WhatsApp consultation integrations.
- **Sana Mart**: Editorial shopping portal for streetwear, footwear, seasonal drops, and promotional campaigns. Includes live catalogue filtering, adaptive image blending, quote requests for custom calendars, WhatsApp concierge checkout, and an integrated real-time Site Control dashboard powered by Supabase.

---

## Key Features

- **Seasonal Campaigns Engine**: Switchable seasonal sections (Independence, Christmas, Black Friday, New Year, Year-End Hampers, School Calendars, and Company Calendars) with custom announcement banners, live catalog tabs, and URL preview modes (`?preview=<key>`).
- **Quote-Based Calendar System**: Custom quotation requests for school and corporate calendars with tailored WhatsApp pre-filled inquiries.
- **Adaptive Hero Visuals**: Multi-stop gradient blending ensuring any uploaded hero image smoothly merges into the editorial aesthetic.
- **Supabase Realtime Sync**: Site settings, hero banners, seasonal section toggles, and product catalogs synchronize live across visitor sessions.
- **Staff Entrance / Site Control**: Secure admin controls to upload photos directly to cloud storage, toggle campaigns, reorder catalogue items, and manage products.
- **Responsive & Accessible**: Optimized for mobile, tablet, and desktop viewports with fluid animations and zero empty-state glitches.

---

## Tech Stack

- **Frontend**: [React 19](https://react.dev/), [TypeScript](https://www.typescriptlang.org/), [Vite](https://vitejs.dev/)
- **Styling**: [Tailwind CSS v4](https://tailwindcss.com/)
- **Animation & 3D**: [Motion](https://motion.dev/), [Three.js](https://threejs.org/) / `@react-three/fiber`
- **Backend & Persistence**: [Supabase](https://supabase.com/) (Realtime Database & Storage)
- **Icons**: [Lucide React](https://lucide.dev/), [Hugeicons](https://hugeicons.com/)

---

## Getting Started

### Prerequisites

- Node.js (v18 or higher recommended)
- npm or yarn

### Installation

```bash
# Clone the repository
git clone https://github.com/your-username/sana-media-marketing.git

# Navigate into the project folder
cd sana-media-marketing

# Install dependencies
npm install
```

### Environment Variables

Create a `.env` file in the project root:

```env
VITE_SUPABASE_URL=your_supabase_project_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
```

### Development Server

```bash
npm run dev
```

The application will be running locally at `http://localhost:3000`.

### Production Build

```bash
npm run build
```

---

## Author & Credits

- **Creator & Designer**: Mupenda Chama
- **Location**: Lusaka, Zambia
- **Copyright**: &copy; 2026 Sana Media Marketing & Sana Mart. All rights reserved.
