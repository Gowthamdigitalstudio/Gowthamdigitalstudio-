export type PageRoute =
  | 'home'
  | 'services'
  | 'portfolio'
  | 'about'
  | 'contact'
  | 'admin'
  | 'terms'
  | 'privacy'
  | 'refund';

export type OrderStatus = 'Pending' | 'In Review' | 'In Progress' | 'Completed' | 'Cancelled';
export type PaymentMethod = 'UPI / QR' | 'Bank Transfer';
export type PaymentStatus = 'Unpaid' | 'Verification Pending' | 'Paid' | 'Refunded';
export type PaymentProofStatus = 'Pending Verification' | 'Verified' | 'Rejected';
export type EnquiryStatus = 'New' | 'Replied' | 'Resolved';

export type PortfolioCategory =
  | 'Poster Designs'
  | 'Advertisement Samples'
  | 'Presentation Samples'
  | 'Excel & Data Entry'
  | 'Social Media Designs'
  | 'Graphic Designing';

export const PORTFOLIO_CATEGORIES: PortfolioCategory[] = [
  'Poster Designs',
  'Advertisement Samples',
  'Presentation Samples',
  'Excel & Data Entry',
  'Social Media Designs',
  'Graphic Designing',
];

export interface ServiceItem {
  id: string;
  title: string;
  category: string;
  shortDescription: string;
  fullDescription: string;
  priceInr: number;
  deliveryTime: string;
  features: string[];
  imageUrl: string;
  iconName: string;
  sortOrder: number;
  active: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface PortfolioProject {
  id: string;
  title: string;
  category: PortfolioCategory;
  clientName: string;
  summary: string;
  outcomeMetric: string;
  imageUrl: string;
  featured: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface OrderRecord {
  id: string;
  orderRef: string;
  customerName: string;
  mobile: string;
  email: string;
  serviceId: string;
  serviceTitle: string;
  servicePriceInr: number;
  projectDescription: string;
  requiredDeadline: string;
  attachmentUrl: string;
  attachmentName: string;
  attachmentSize: number;
  paymentMethod?: PaymentMethod;
  paymentStatus?: PaymentStatus;
  paymentReference?: string;
  status: OrderStatus;
  adminNotes: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface PaymentProofRecord {
  id: string;
  orderId: string;
  orderRef: string;
  payerName: string;
  paymentMethod: 'UPI / QR' | 'Bank Transfer' | 'PhonePe / GPay / Paytm';
  transactionId: string;
  amountInr: number;
  screenshotUrl: string;
  status: PaymentProofStatus;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface PaymentConfig {
  upiId: string;
  upiName: string;
  upiPhone: string;
  qrImageUrl: string;
  bankAccountName: string;
  bankName: string;
  bankAccountNumber: string;
  bankIfsc: string;
  paymentInstructions: string;
  acceptUpi: boolean;
  acceptBankTransfer: boolean;
  acceptWhatsAppPay: boolean;
  updatedAt?: unknown;
}

export interface EnquiryRecord {
  id: string;
  name: string;
  email: string;
  phone: string;
  subject: string;
  message: string;
  status: EnquiryStatus;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface BusinessSettings {
  businessName: string;
  founderName: string;
  phone: string;
  whatsapp: string;
  email: string;
  location: string;
  tagline: string;
  instagramUrl: string;
  linkedinUrl: string;
  behanceUrl: string;
  updatedAt?: unknown;
}

export type VisitorPageName = Exclude<PageRoute, 'admin'>;
export type VisitorDeviceType = 'Mobile' | 'Tablet' | 'Desktop';

export interface VisitorStatRecord {
  id: string;
  date: string;
  visits: number;
  uniqueVisitors: number;
  updatedAt?: unknown;
}

export interface VisitorEventRecord {
  id: string;
  dateKey: string;
  page: VisitorPageName;
  deviceType: VisitorDeviceType;
  source: string;
  isUniqueToday: boolean;
  createdAt?: unknown;
}

// Validation constants synchronized verbatim with firebase-blueprint.json & firestore.rules
export const VALIDATION_LIMITS = {
  ID_REGEX: /^[a-zA-Z0-9_-]+$/,
  ORDER_REF_REGEX: /^GDS-[0-9]{4}-[A-Z0-9]{4,8}$/,
  MOBILE_REGEX: /^[+]?[0-9\s\-()]{8,20}$/,
  EMAIL_REGEX: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
  NAME_MIN: 2,
  NAME_MAX: 100,
  DESCRIPTION_MIN: 10,
  DESCRIPTION_MAX: 3000,
  ENQUIRY_MESSAGE_MIN: 10,
  ENQUIRY_MESSAGE_MAX: 2500,
  SUBJECT_MIN: 2,
  SUBJECT_MAX: 150,
  TITLE_MIN: 2,
  TITLE_MAX: 120,
  SHORT_DESC_MIN: 5,
  SHORT_DESC_MAX: 240,
  FULL_DESC_MIN: 10,
  FULL_DESC_MAX: 1500,
  SUMMARY_MIN: 5,
  SUMMARY_MAX: 600,
  MAX_ATTACHMENT_BYTES: 5 * 1024 * 1024,
  MAX_FALLBACK_BYTES: 450 * 1024,
};
