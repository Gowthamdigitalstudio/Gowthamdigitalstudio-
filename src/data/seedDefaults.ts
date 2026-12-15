import type {
  BusinessSettings,
  PaymentConfig,
  PortfolioProject,
  ServiceItem,
} from '../types/studio';

export const HERO_IMAGE_URL = '/src/assets/images/hero_luxury_studio_1797245501727.jpg';

export const DEFAULT_BUSINESS_SETTINGS: BusinessSettings = {
  businessName: 'GOWTHAM DIGITAL STUDIOS',
  founderName: 'Gowtham Kumar',
  phone: '+91 7022994180',
  whatsapp: '+91 7022994180',
  email: 'gauthamkumar2424@gmail.com',
  location: 'India',
  tagline: 'Transforming Ideas Into Digital Excellence.',
  instagramUrl: 'https://instagram.com',
  linkedinUrl: 'https://linkedin.com',
  behanceUrl: 'https://behance.net',
};

export const NAVI_QR_IMAGE_URL =
  '/assets/aistudio/NaviQR_Mr_Gowtham_Kumar_14122026201636392_11d38434.png';

export const DEFAULT_PAYMENT_CONFIG: PaymentConfig = {
  upiId: '7022994180-2@nyes',
  upiName: 'Mr Gowtham Kumar',
  upiPhone: '+91 7022994180',
  qrImageUrl: NAVI_QR_IMAGE_URL,
  bankAccountName: 'Gowtham Kumar',
  bankName: '',
  bankAccountNumber: '',
  bankIfsc: '',
  paymentInstructions:
    'Scan the Navi / UPI QR code or pay directly using UPI ID 7022994180-2@nyes (GPay, PhonePe, Paytm, Navi), then verify your UTR / Transaction ID to finalize your order and get your Company Slip.',
  acceptUpi: true,
  acceptBankTransfer: true,
  acceptWhatsAppPay: false,
};

export const DEFAULT_SERVICES: ServiceItem[] = [
  {
    id: 'svc_data_entry_excel',
    title: 'Data Entry & Excel',
    category: 'Data & Analytics',
    shortDescription:
      'Accurate spreadsheet structuring, automated formulas, pivot tables, and clean business data organization.',
    fullDescription:
      'Precision Excel workbooks, CRM cleaning, invoice logs, automated lookup formulas, and structured tabular reporting tailored for entrepreneurs, academic teams, and growing companies.',
    priceInr: 50,
    deliveryTime: '24–48 Hours',
    features: [
      'Clean formatting & duplicate removal',
      'Custom Excel formulas & pivot summaries',
      'CSV / PDF / XLSX ready exports',
      '100% confidentiality & verification',
    ],
    imageUrl: '/src/assets/images/portfolio_excel_data_1797245502524.jpg',
    iconName: 'Table2',
    sortOrder: 1,
    active: true,
  },
  {
    id: 'svc_poster_advertisement',
    title: 'Poster & Advertisement Design',
    category: 'Campaign Creative',
    shortDescription:
      'High-converting commercial posters, event flyers, and promotional campaign graphics ready for print and web.',
    fullDescription:
      'Editorial-grade promotional posters and brand advertisements engineered for instant visual authority across WhatsApp campaigns, outdoor print, retail storefronts, and digital launches.',
    priceInr: 50,
    deliveryTime: '24–48 Hours',
    features: [
      'Print-ready CMYK & crisp digital RGB files',
      'Custom typography & brand color matching',
      '2 rounds of layout refinement',
      'Multiple aspect ratios on request',
    ],
    imageUrl: '/src/assets/images/portfolio_poster_ad_1797245503545.jpg',
    iconName: 'Megaphone',
    sortOrder: 2,
    active: true,
  },
  {
    id: 'svc_powerpoint_presentations',
    title: 'PowerPoint Presentations',
    category: 'Executive Decks',
    shortDescription:
      'Investor pitch decks, college seminar slides, and corporate keynote presentations crafted with visual clarity.',
    fullDescription:
      'Bespoke slide decks built from raw notes or outlines. Every slide balances structured storytelling, custom diagrams, consistent visual hierarchy, and executive polish.',
    priceInr: 50,
    deliveryTime: '2–3 Days',
    features: [
      'Custom master slide template & icon system',
      'Data charts & clean infographic layouts',
      'Editable PPTX & shareable PDF delivery',
      'Speaker-ready visual pacing',
    ],
    imageUrl: '/src/assets/images/portfolio_presentation_1797245502430.jpg',
    iconName: 'Presentation',
    sortOrder: 3,
    active: true,
  },
  {
    id: 'svc_graphic_designing',
    title: 'Graphic Designing',
    category: 'Brand Identity',
    shortDescription:
      'Cohesive logos, business cards, brochures, brand kits, and bespoke visual assets built to stand out.',
    fullDescription:
      'Complete visual identity design for startups, personal brands, and creators—covering wordmarks, stationery suites, brochures, product packaging mockups, and cohesive brand guidelines.',
    priceInr: 50,
    deliveryTime: '3–4 Days',
    features: [
      'Original vector artwork & scalable files',
      'Stationery & digital brand kit options',
      'High-resolution PNG, SVG & PDF exports',
      'Dedicated revision cycles',
    ],
    imageUrl: '/src/assets/images/portfolio_brand_identity_1797245501865.jpg',
    iconName: 'PenTool',
    sortOrder: 4,
    active: true,
  },
  {
    id: 'svc_social_media_management',
    title: 'Social Media Management',
    category: 'Growth & Content',
    shortDescription:
      'Curated Instagram carousels, content calendars, Reels covers, and consistent visual brand storytelling.',
    fullDescription:
      'End-to-end social media creative direction including grid planning, cohesive post templates, caption structuring, and campaign visuals designed to elevate audience trust.',
    priceInr: 50,
    deliveryTime: 'Weekly / Monthly',
    features: [
      'Cohesive multi-post feed & story templates',
      'Content scheduling & caption copywriting',
      'Hashtag & audience positioning kit',
      'Monthly visual consistency review',
    ],
    imageUrl: '/src/assets/images/portfolio_social_media_1797245502761.jpg',
    iconName: 'Share2',
    sortOrder: 5,
    active: true,
  },
  {
    id: 'svc_digital_business_support',
    title: 'Digital Business Support',
    category: 'Operations & Admin',
    shortDescription:
      'Reliable document formatting, PDF conversions, digital forms, catalog updates, and virtual studio assistance.',
    fullDescription:
      'Flexible digital operations support for busy founders, educators, and small businesses—spanning polished Word/PDF reports, online form setup, catalog cleanup, and recurring digital tasks.',
    priceInr: 50,
    deliveryTime: '24–48 Hours',
    features: [
      'Professional Word & PDF document formatting',
      'Digital catalogue & price-list updates',
      'Google Forms & workflow organization',
      'Priority WhatsApp coordination',
    ],
    imageUrl: '/src/assets/images/hero_luxury_studio_1797245501727.jpg',
    iconName: 'Briefcase',
    sortOrder: 6,
    active: true,
  },
];

export const DEFAULT_PORTFOLIO: PortfolioProject[] = [
  {
    id: 'port_aura_poster',
    title: 'Aura Luxury Seasonal Poster Series',
    category: 'Poster Designs',
    clientName: 'Aura Lifestyle India',
    summary:
      'Gold-foil inspired editorial poster suite created for a flagship autumn/winter retail launch across print and digital channels.',
    outcomeMetric: '3.2x Event Walk-in Inquiries',
    imageUrl: '/src/assets/images/portfolio_poster_ad_1797245503545.jpg',
    featured: true,
  },
  {
    id: 'port_aurora_pitch',
    title: 'Aurora Ventures Executive Pitch Deck',
    category: 'Presentation Samples',
    clientName: 'Aurora Ventures',
    summary:
      '22-slide investor presentation featuring bespoke financial trajectory charts, dark-mode executive typography, and clear KPI narratives.',
    outcomeMetric: '22 Slides · 48h Turnaround',
    imageUrl: '/src/assets/images/portfolio_presentation_1797245502430.jpg',
    featured: true,
  },
  {
    id: 'port_arch_analytics',
    title: 'Quarterly Financial & KPI Workbook',
    category: 'Excel & Data Entry',
    clientName: 'Meridian Buildcon',
    summary:
      'Automated multi-sheet Excel financial tracker unifying 4,500+ line items with dynamic margin alerts and executive summary dashboards.',
    outcomeMetric: '4,500+ Rows · Zero Formula Errors',
    imageUrl: '/src/assets/images/portfolio_excel_data_1797245502524.jpg',
    featured: true,
  },
  {
    id: 'port_aura_social',
    title: 'Curated Instagram Grid & Campaign Kit',
    category: 'Social Media Designs',
    clientName: 'Maison Aura Studio',
    summary:
      '9-tile luxury social feed architecture pairing editorial photography frames, refined serif quotes, and cohesive product spotlights.',
    outcomeMetric: '+165% Profile Engagement in 30 Days',
    imageUrl: '/src/assets/images/portfolio_social_media_1797245502761.jpg',
    featured: true,
  },
  {
    id: 'port_archetype_identity',
    title: 'Archetype Bespoke Stationery & Brand Kit',
    category: 'Advertisement Samples',
    clientName: 'Archetype Design Co.',
    summary:
      'Complete brand identity collateral including gold-embossed business cards, presentation folders, and commercial brand launch ads.',
    outcomeMetric: 'Full Print & Digital Brand Suite',
    imageUrl: '/src/assets/images/portfolio_brand_identity_1797245501865.jpg',
    featured: false,
  },
  {
    id: 'port_studio_retainer',
    title: 'Digital Operations & Studio Command System',
    category: 'Graphic Designing',
    clientName: 'Apex Retail Partners',
    summary:
      'End-to-end digital brand catalog, price sheets, and weekly promotional creative deliverables managed under a single studio workflow.',
    outcomeMetric: '14 Monthly Deliverables On-Time',
    imageUrl: '/src/assets/images/hero_luxury_studio_1797245501727.jpg',
    featured: false,
  },
];
