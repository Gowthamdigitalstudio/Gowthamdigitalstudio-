import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  increment,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import {
  DEFAULT_BUSINESS_SETTINGS,
  DEFAULT_PAYMENT_CONFIG,
  DEFAULT_PORTFOLIO,
  DEFAULT_SERVICES,
} from '../data/seedDefaults';
import type {
  BusinessSettings,
  EnquiryRecord,
  EnquiryStatus,
  OrderRecord,
  OrderStatus,
  PageRoute,
  PaymentConfig,
  PaymentMethod,
  PaymentProofRecord,
  PaymentProofStatus,
  PaymentStatus,
  PortfolioProject,
  ServiceItem,
  VisitorDeviceType,
  VisitorEventRecord,
  VisitorPageName,
  VisitorStatRecord,
} from '../types/studio';
import {
  BOOTSTRAPPED_ADMIN_EMAILS,
  auth,
  db,
  handleFirestoreError,
  OperationType,
} from './firebase';

export function generateId(prefix: string): string {
  const random = Math.random().toString(36).slice(2, 8);
  const stamp = Date.now().toString(36);
  return `${prefix}_${stamp}_${random}`.replace(/[^a-zA-Z0-9_-]/g, '');
}

export function generateOrderRef(): string {
  const year = new Date().getFullYear();
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  for (let i = 0; i < 6; i += 1) {
    suffix += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return `GDS-${year}-${suffix}`;
}

export function formatWhatsAppUrl(phoneOrNumber: string, message: string): string {
  const digits = phoneOrNumber.replace(/[^0-9]/g, '');
  const normalized = digits.length === 10 ? `91${digits}` : digits;
  return `https://wa.me/${normalized}?text=${encodeURIComponent(message)}`;
}

// Public catalog reads
export async function fetchServices(): Promise<{ items: ServiceItem[]; isSeeded: boolean }> {
  const path = 'services';
  try {
    const q = query(collection(db, path), orderBy('sortOrder', 'asc'), limit(50));
    const snap = await getDocs(q);
    if (snap.empty) {
      return { items: DEFAULT_SERVICES, isSeeded: false };
    }
    const items = snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<ServiceItem, 'id'>),
    }));
    return { items, isSeeded: true };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchPortfolio(): Promise<{ items: PortfolioProject[]; isSeeded: boolean }> {
  const path = 'portfolio';
  try {
    const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(60));
    const snap = await getDocs(q);
    if (snap.empty) {
      return { items: DEFAULT_PORTFOLIO, isSeeded: false };
    }
    const items = snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<PortfolioProject, 'id'>),
    }));
    return { items, isSeeded: true };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchBusinessSettings(): Promise<{ settings: BusinessSettings; isSeeded: boolean }> {
  const path = 'settings/business';
  try {
    const snap = await getDoc(doc(db, 'settings', 'business'));
    if (!snap.exists()) {
      return { settings: DEFAULT_BUSINESS_SETTINGS, isSeeded: false };
    }
    const stored = snap.data() as BusinessSettings;
    return {
      settings: {
        ...DEFAULT_BUSINESS_SETTINGS,
        ...stored,
        email: stored.email?.trim() || DEFAULT_BUSINESS_SETTINGS.email,
      },
      isSeeded: true,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function fetchPaymentConfig(): Promise<{ config: PaymentConfig; isSeeded: boolean }> {
  const path = 'settings/payment';
  try {
    const snap = await getDoc(doc(db, 'settings', 'payment'));
    if (!snap.exists()) {
      return { config: DEFAULT_PAYMENT_CONFIG, isSeeded: false };
    }
    const stored = snap.data() as PaymentConfig;
    return {
      config: {
        ...DEFAULT_PAYMENT_CONFIG,
        ...stored,
        upiId: stored.upiId?.trim() || DEFAULT_PAYMENT_CONFIG.upiId,
        upiName: stored.upiName?.trim() || DEFAULT_PAYMENT_CONFIG.upiName,
        upiPhone: stored.upiPhone?.trim() || DEFAULT_PAYMENT_CONFIG.upiPhone,
        qrImageUrl: stored.qrImageUrl?.trim() || DEFAULT_PAYMENT_CONFIG.qrImageUrl,
        acceptWhatsAppPay: false,
      },
      isSeeded: true,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export function buildUpiDeepLink(
  upiId: string,
  payeeName: string,
  amountInr: number,
  orderRef: string,
): string {
  const params = new URLSearchParams({
    pa: upiId.trim(),
    pn: payeeName.trim() || 'GOWTHAM DIGITAL STUDIOS',
    am: Number(amountInr).toFixed(2),
    cu: 'INR',
    tn: `Order ${orderRef}`,
  });
  return `upi://pay?${params.toString()}`;
}

// Customer public writes (write-only dropbox)
export interface CreateOrderInput {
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
  paymentMethod: PaymentMethod;
  paymentStatus: 'Verification Pending' | 'Paid';
  paymentReference: string;
  preGeneratedOrderRef?: string;
}

export async function createOrder(input: CreateOrderInput): Promise<{ id: string; orderRef: string }> {
  const id = generateId('ord');
  const orderRef = input.preGeneratedOrderRef || generateOrderRef();
  const path = `orders/${id}`;
  try {
    await setDoc(doc(db, 'orders', id), {
      orderRef,
      customerName: input.customerName.trim(),
      mobile: input.mobile.trim(),
      email: input.email.trim().toLowerCase(),
      serviceId: input.serviceId.trim(),
      serviceTitle: input.serviceTitle.trim(),
      servicePriceInr: Number(input.servicePriceInr),
      projectDescription: input.projectDescription.trim(),
      requiredDeadline: input.requiredDeadline.trim(),
      attachmentUrl: input.attachmentUrl.trim(),
      attachmentName: input.attachmentName.trim(),
      attachmentSize: Math.max(0, Math.round(input.attachmentSize)),
      paymentMethod: input.paymentMethod,
      paymentStatus: input.paymentStatus,
      paymentReference: input.paymentReference.trim(),
      status: 'Pending',
      adminNotes: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return { id, orderRef };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export interface CreatePaymentProofInput {
  orderId: string;
  orderRef: string;
  payerName: string;
  paymentMethod: 'UPI / QR' | 'Bank Transfer' | 'PhonePe / GPay / Paytm';
  transactionId: string;
  amountInr: number;
  screenshotUrl: string;
  status?: 'Pending Verification' | 'Verified';
}

export async function createPaymentProof(input: CreatePaymentProofInput): Promise<string> {
  const id = generateId('pay');
  const path = `payment_proofs/${id}`;
  try {
    await setDoc(doc(db, 'payment_proofs', id), {
      orderId: input.orderId.trim(),
      orderRef: input.orderRef.trim(),
      payerName: input.payerName.trim(),
      paymentMethod: input.paymentMethod,
      transactionId: input.transactionId.trim(),
      amountInr: Number(input.amountInr),
      screenshotUrl: input.screenshotUrl.trim(),
      status: input.status || 'Pending Verification',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export interface CreateEnquiryInput {
  name: string;
  email: string;
  phone: string;
  subject: string;
  message: string;
}

export async function createEnquiry(input: CreateEnquiryInput): Promise<string> {
  const id = generateId('enq');
  const path = `enquiries/${id}`;
  try {
    await setDoc(doc(db, 'enquiries', id), {
      name: input.name.trim(),
      email: input.email.trim().toLowerCase(),
      phone: input.phone.trim(),
      subject: input.subject.trim(),
      message: input.message.trim(),
      status: 'New',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

// Admin verification & operations
export async function checkIsAdminUser(): Promise<boolean> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) return false;
  const userEmail = user.email?.toLowerCase() || '';
  if (BOOTSTRAPPED_ADMIN_EMAILS.some((email) => email.toLowerCase() === userEmail)) {
    return true;
  }
  try {
    const snap = await getDoc(doc(db, 'admins', user.uid));
    return snap.exists() && snap.data()?.role === 'admin';
  } catch {
    return false;
  }
}

export async function seedDefaultCatalogToFirestore(): Promise<void> {
  try {
    const batch = writeBatch(db);
    const svcSnap = await getDocs(query(collection(db, 'services'), limit(1)));
    if (svcSnap.empty) {
      for (const svc of DEFAULT_SERVICES) {
        const { id, ...rest } = svc;
        batch.set(doc(db, 'services', id), {
          ...rest,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    }

    const portSnap = await getDocs(query(collection(db, 'portfolio'), limit(1)));
    if (portSnap.empty) {
      for (const proj of DEFAULT_PORTFOLIO) {
        const { id, ...rest } = proj;
        batch.set(doc(db, 'portfolio', id), {
          ...rest,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    }

    const bizSnap = await getDoc(doc(db, 'settings', 'business'));
    if (!bizSnap.exists()) {
      batch.set(doc(db, 'settings', 'business'), {
        ...DEFAULT_BUSINESS_SETTINGS,
        updatedAt: serverTimestamp(),
      });
    }

    const paySnap = await getDoc(doc(db, 'settings', 'payment'));
    if (!paySnap.exists()) {
      batch.set(doc(db, 'settings', 'payment'), {
        ...DEFAULT_PAYMENT_CONFIG,
        updatedAt: serverTimestamp(),
      });
    }

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'catalog_seed');
  }
}

export async function adminFetchOrders(): Promise<OrderRecord[]> {
  const path = 'orders';
  try {
    const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<OrderRecord, 'id'>),
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function adminUpdateOrder(
  orderId: string,
  status: OrderStatus,
  adminNotes: string,
  paymentMethod: PaymentMethod,
  paymentStatus: PaymentStatus,
  paymentReference: string,
): Promise<void> {
  const path = `orders/${orderId}`;
  try {
    await updateDoc(doc(db, 'orders', orderId), {
      status,
      adminNotes: adminNotes.trim().slice(0, 1000),
      paymentMethod,
      paymentStatus,
      paymentReference: paymentReference.trim().slice(0, 120),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function adminFetchPaymentProofs(): Promise<PaymentProofRecord[]> {
  const path = 'payment_proofs';
  try {
    const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<PaymentProofRecord, 'id'>),
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function adminUpdatePaymentProofStatus(
  proofId: string,
  status: PaymentProofStatus,
): Promise<void> {
  const path = `payment_proofs/${proofId}`;
  try {
    await updateDoc(doc(db, 'payment_proofs', proofId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function adminDeleteOrder(orderId: string): Promise<void> {
  const path = `orders/${orderId}`;
  try {
    await deleteDoc(doc(db, 'orders', orderId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function adminFetchEnquiries(): Promise<EnquiryRecord[]> {
  const path = 'enquiries';
  try {
    const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<EnquiryRecord, 'id'>),
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function adminUpdateEnquiryStatus(
  enquiryId: string,
  status: EnquiryStatus,
): Promise<void> {
  const path = `enquiries/${enquiryId}`;
  try {
    await updateDoc(doc(db, 'enquiries', enquiryId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function adminDeleteEnquiry(enquiryId: string): Promise<void> {
  const path = `enquiries/${enquiryId}`;
  try {
    await deleteDoc(doc(db, 'enquiries', enquiryId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function adminSaveService(
  service: Omit<ServiceItem, 'createdAt' | 'updatedAt'>,
  isNew: boolean,
): Promise<void> {
  const id = service.id || generateId('svc');
  const path = `services/${id}`;
  const cleanFeatures = service.features
    .map((f) => f.trim())
    .filter(Boolean)
    .slice(0, 10);
  if (cleanFeatures.length === 0) {
    cleanFeatures.push('Custom studio deliverable');
  }

  try {
    const existingSnap = isNew ? null : await getDoc(doc(db, 'services', id));
    if (isNew || !existingSnap?.exists()) {
      await setDoc(doc(db, 'services', id), {
        title: service.title.trim(),
        category: service.category.trim(),
        shortDescription: service.shortDescription.trim(),
        fullDescription: service.fullDescription.trim(),
        priceInr: Number(service.priceInr),
        deliveryTime: service.deliveryTime.trim(),
        features: cleanFeatures,
        imageUrl: service.imageUrl.trim(),
        iconName: service.iconName.trim() || 'Sparkles',
        sortOrder: Number(service.sortOrder),
        active: Boolean(service.active),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(doc(db, 'services', id), {
        title: service.title.trim(),
        category: service.category.trim(),
        shortDescription: service.shortDescription.trim(),
        fullDescription: service.fullDescription.trim(),
        priceInr: Number(service.priceInr),
        deliveryTime: service.deliveryTime.trim(),
        features: cleanFeatures,
        imageUrl: service.imageUrl.trim(),
        iconName: service.iconName.trim() || 'Sparkles',
        sortOrder: Number(service.sortOrder),
        active: Boolean(service.active),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function adminDeleteService(serviceId: string): Promise<void> {
  const path = `services/${serviceId}`;
  try {
    await deleteDoc(doc(db, 'services', serviceId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function adminSavePortfolioProject(
  project: Omit<PortfolioProject, 'createdAt' | 'updatedAt'>,
  isNew: boolean,
): Promise<void> {
  const id = project.id || generateId('port');
  const path = `portfolio/${id}`;
  try {
    const existingSnap = isNew ? null : await getDoc(doc(db, 'portfolio', id));
    if (isNew || !existingSnap?.exists()) {
      await setDoc(doc(db, 'portfolio', id), {
        title: project.title.trim(),
        category: project.category,
        clientName: project.clientName.trim(),
        summary: project.summary.trim(),
        outcomeMetric: project.outcomeMetric.trim(),
        imageUrl: project.imageUrl.trim(),
        featured: Boolean(project.featured),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(doc(db, 'portfolio', id), {
        title: project.title.trim(),
        category: project.category,
        clientName: project.clientName.trim(),
        summary: project.summary.trim(),
        outcomeMetric: project.outcomeMetric.trim(),
        imageUrl: project.imageUrl.trim(),
        featured: Boolean(project.featured),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function adminDeletePortfolioProject(projectId: string): Promise<void> {
  const path = `portfolio/${projectId}`;
  try {
    await deleteDoc(doc(db, 'portfolio', projectId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function adminSaveBusinessSettings(settings: BusinessSettings): Promise<void> {
  const path = 'settings/business';
  try {
    const existingSnap = await getDoc(doc(db, 'settings', 'business'));
    const payload = {
      businessName: settings.businessName.trim(),
      founderName: settings.founderName.trim(),
      phone: settings.phone.trim(),
      whatsapp: settings.whatsapp.trim(),
      email: settings.email.trim(),
      location: settings.location.trim(),
      tagline: settings.tagline.trim(),
      instagramUrl: settings.instagramUrl.trim(),
      linkedinUrl: settings.linkedinUrl.trim(),
      behanceUrl: settings.behanceUrl.trim(),
      updatedAt: serverTimestamp(),
    };
    if (existingSnap.exists()) {
      await updateDoc(doc(db, 'settings', 'business'), payload);
    } else {
      await setDoc(doc(db, 'settings', 'business'), payload);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function adminSavePaymentConfig(config: PaymentConfig): Promise<void> {
  const path = 'settings/payment';
  try {
    const existingSnap = await getDoc(doc(db, 'settings', 'payment'));
    const payload = {
      upiId: config.upiId.trim(),
      upiName: config.upiName.trim() || 'GOWTHAM DIGITAL STUDIOS',
      upiPhone: config.upiPhone.trim() || '+91 7022994180',
      qrImageUrl: config.qrImageUrl.trim(),
      bankAccountName: config.bankAccountName.trim(),
      bankName: config.bankName.trim(),
      bankAccountNumber: config.bankAccountNumber.trim(),
      bankIfsc: config.bankIfsc.trim().toUpperCase(),
      paymentInstructions: config.paymentInstructions.trim(),
      acceptUpi: Boolean(config.acceptUpi),
      acceptBankTransfer: Boolean(config.acceptBankTransfer),
      acceptWhatsAppPay: Boolean(config.acceptWhatsAppPay),
      updatedAt: serverTimestamp(),
    };
    if (existingSnap.exists()) {
      await updateDoc(doc(db, 'settings', 'payment'), payload);
    } else {
      await setDoc(doc(db, 'settings', 'payment'), payload);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

// Customer website traffic analytics (session-deduplicated, zero PII)
function getTodayDateKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function detectDeviceType(): VisitorDeviceType {
  if (typeof window === 'undefined') return 'Desktop';
  if (window.innerWidth < 640) return 'Mobile';
  if (window.innerWidth < 1024) return 'Tablet';
  return 'Desktop';
}

function detectTrafficSource(): string {
  if (typeof window === 'undefined') return 'Direct';
  try {
    const params = new URLSearchParams(window.location.search);
    const utm = (params.get('utm_source') || params.get('ref') || '').trim();
    if (utm) return utm.slice(0, 50);

    const ref = (document.referrer || '').toLowerCase();
    if (!ref) return 'Direct';
    if (ref.includes('wa.me') || ref.includes('whatsapp')) return 'WhatsApp';
    if (ref.includes('google.')) return 'Google';
    if (ref.includes('instagram.')) return 'Instagram';
    if (ref.includes('facebook.') || ref.includes('fb.')) return 'Facebook';
    if (ref.includes('linkedin.')) return 'LinkedIn';
    if (ref.includes('mail.google') || ref.includes('outlook')) return 'Email Invite';

    const host = new URL(document.referrer).hostname.replace(/^www\./, '');
    if (host && host !== window.location.hostname) {
      return host.slice(0, 50);
    }
    return 'Direct';
  } catch {
    return 'Direct';
  }
}

const VALID_VISITOR_PAGES: Set<VisitorPageName> = new Set([
  'home',
  'services',
  'portfolio',
  'about',
  'contact',
  'terms',
  'privacy',
  'refund',
]);

export async function recordWebsiteVisit(route: PageRoute): Promise<void> {
  if (typeof window === 'undefined' || route === 'admin') return;
  const page: VisitorPageName = VALID_VISITOR_PAGES.has(route as VisitorPageName)
    ? (route as VisitorPageName)
    : 'home';

  try {
    if (window.sessionStorage.getItem('gds_visit_recorded') === '1') {
      return;
    }
    window.sessionStorage.setItem('gds_visit_recorded', '1');

    const dateKey = getTodayDateKey();
    let isUniqueToday = true;
    try {
      const lastDay = window.localStorage.getItem('gds_last_visit_day');
      if (lastDay === dateKey) {
        isUniqueToday = false;
      } else {
        window.localStorage.setItem('gds_last_visit_day', dateKey);
      }
    } catch {
      // Ignore storage failures in strict private browsing
    }

    const statsRef = doc(db, 'visitor_stats', dateKey);
    try {
      await updateDoc(statsRef, {
        visits: increment(1),
        uniqueVisitors: increment(isUniqueToday ? 1 : 0),
        updatedAt: serverTimestamp(),
      });
    } catch {
      try {
        await setDoc(statsRef, {
          date: dateKey,
          visits: 1,
          uniqueVisitors: isUniqueToday ? 1 : 0,
          updatedAt: serverTimestamp(),
        });
      } catch {
        // Retry update once in case another visitor created today's doc concurrently
        await updateDoc(statsRef, {
          visits: increment(1),
          uniqueVisitors: increment(isUniqueToday ? 1 : 0),
          updatedAt: serverTimestamp(),
        });
      }
    }

    const eventId = generateId('vis');
    await setDoc(doc(db, 'visitor_events', eventId), {
      dateKey,
      page,
      deviceType: detectDeviceType(),
      source: detectTrafficSource(),
      isUniqueToday,
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    console.warn('Visitor tracking skipped:', err);
  }
}

export async function adminFetchVisitorStats(): Promise<VisitorStatRecord[]> {
  const path = 'visitor_stats';
  try {
    const q = query(collection(db, path), orderBy('date', 'desc'), limit(60));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<VisitorStatRecord, 'id'>),
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function adminFetchVisitorEvents(): Promise<VisitorEventRecord[]> {
  const path = 'visitor_events';
  try {
    const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<VisitorEventRecord, 'id'>),
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}
