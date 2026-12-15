import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  BarChart3,
  Briefcase,
  Building2,
  CheckCircle2,
  Copy,
  CreditCard,
  Database,
  Download,
  Edit3,
  Eye,
  FileText,
  FolderKanban,
  Inbox,
  Loader2,
  Lock,
  LogOut,
  Mail,
  MessageCircle,
  Package,
  Plus,
  QrCode,
  RefreshCw,
  Settings,
  ShieldAlert,
  Smartphone,
  Trash2,
  Upload,
} from 'lucide-react';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { DEFAULT_PAYMENT_CONFIG, DEFAULT_SERVICES } from '../data/seedDefaults';
import { auth, logOut, signInWithGoogle } from '../lib/firebase';
import {
  adminDeleteEnquiry,
  adminDeleteOrder,
  adminDeletePortfolioProject,
  adminDeleteService,
  adminFetchEnquiries,
  adminFetchOrders,
  adminFetchPaymentProofs,
  adminFetchVisitorEvents,
  adminFetchVisitorStats,
  adminSaveBusinessSettings,
  adminSavePaymentConfig,
  adminSavePortfolioProject,
  adminSaveService,
  adminUpdateEnquiryStatus,
  adminUpdateOrder,
  adminUpdatePaymentProofStatus,
  buildUpiDeepLink,
  checkIsAdminUser,
  formatWhatsAppUrl,
  generateId,
  seedDefaultCatalogToFirestore,
} from '../lib/studioApi';
import {
  resolveAttachmentDataUrl,
  uploadStudioFile,
  validateAttachmentFile,
} from '../lib/uploads';
import {
  PORTFOLIO_CATEGORIES,
  type BusinessSettings,
  type EnquiryRecord,
  type EnquiryStatus,
  type OrderRecord,
  type OrderStatus,
  type PaymentConfig,
  type PaymentMethod,
  type PaymentProofRecord,
  type PaymentProofStatus,
  type PaymentStatus,
  type PortfolioCategory,
  type PortfolioProject,
  type ServiceItem,
  type VisitorEventRecord,
  type VisitorStatRecord,
} from '../types/studio';
import { getDefaultShareWebsiteUrl } from '../lib/gmailMailer';
import { CompanySlip } from './CompanySlip';
import { MailAccessPanel } from './MailAccessPanel';
import { StudioImage } from './StudioImage';
import { UpiQrCode } from './UpiQrCode';
import { VisitorAnalyticsPanel } from './VisitorAnalyticsPanel';

interface AdminDashboardProps {
  services: ServiceItem[];
  portfolio: PortfolioProject[];
  settings: BusinessSettings;
  paymentConfig: PaymentConfig;
  isCatalogSeeded: boolean;
  onRefreshPublicData: () => Promise<void>;
}

type AdminTab =
  | 'orders'
  | 'visitors'
  | 'payments'
  | 'mail'
  | 'services'
  | 'portfolio'
  | 'enquiries'
  | 'business';

const ORDER_STATUSES: OrderStatus[] = [
  'Pending',
  'In Review',
  'In Progress',
  'Completed',
  'Cancelled',
];

const PAYMENT_STATUSES: PaymentStatus[] = [
  'Unpaid',
  'Verification Pending',
  'Paid',
  'Refunded',
];

const PAYMENT_METHODS: PaymentMethod[] = ['UPI / QR', 'Bank Transfer'];

const PAYMENT_PROOF_STATUSES: PaymentProofStatus[] = [
  'Pending Verification',
  'Verified',
  'Rejected',
];

const ENQUIRY_STATUSES: EnquiryStatus[] = ['New', 'Replied', 'Resolved'];

function formatDate(ts: unknown): string {
  if (!ts) return 'Just now';
  if (typeof ts === 'object' && ts !== null && 'toDate' in ts) {
    const d = (ts as { toDate: () => Date }).toDate();
    return d.toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  }
  return '—';
}

export function AdminDashboard({
  services,
  portfolio,
  settings,
  paymentConfig,
  isCatalogSeeded,
  onRefreshPublicData,
}: AdminDashboardProps) {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [checkingRole, setCheckingRole] = useState(false);

  const [activeTab, setActiveTab] = useState<AdminTab>('orders');
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [enquiries, setEnquiries] = useState<EnquiryRecord[]>([]);
  const [paymentProofs, setPaymentProofs] = useState<PaymentProofRecord[]>([]);
  const [visitorStats, setVisitorStats] = useState<VisitorStatRecord[]>([]);
  const [visitorEvents, setVisitorEvents] = useState<VisitorEventRecord[]>([]);
  const [loadingAdminData, setLoadingAdminData] = useState(false);
  const [statusBanner, setStatusBanner] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null,
  );

  // Order detail & status editing state
  const [orderStatusFilter, setOrderStatusFilter] = useState<'All' | OrderStatus>('All');
  const [selectedOrder, setSelectedOrder] = useState<OrderRecord | null>(null);
  const [editOrderStatus, setEditOrderStatus] = useState<OrderStatus>('Pending');
  const [editOrderNotes, setEditOrderNotes] = useState('');
  const [editPaymentMethod, setEditPaymentMethod] = useState<PaymentMethod>('UPI / QR');
  const [editPaymentStatus, setEditPaymentStatus] = useState<PaymentStatus>('Unpaid');
  const [editPaymentReference, setEditPaymentReference] = useState('');
  const [savingOrder, setSavingOrder] = useState(false);
  const [loadingAttachment, setLoadingAttachment] = useState(false);
  const [showOrderSlip, setShowOrderSlip] = useState(false);

  // Payment receive config & proof verification state
  const [payForm, setPayForm] = useState<PaymentConfig>(paymentConfig);
  const [qrImageFile, setQrImageFile] = useState<File | null>(null);
  const [savingPayConfig, setSavingPayConfig] = useState(false);
  const [loadingProofScreenshotId, setLoadingProofScreenshotId] = useState<string | null>(null);

  // Service editing state
  const [editingService, setEditingService] = useState<ServiceItem | null>(null);
  const [isNewService, setIsNewService] = useState(false);
  const [svcFeaturesText, setSvcFeaturesText] = useState('');
  const [savingService, setSavingService] = useState(false);

  // Portfolio editing state
  const [editingProject, setEditingProject] = useState<PortfolioProject | null>(null);
  const [isNewProject, setIsNewProject] = useState(false);
  const [projectImageFile, setProjectImageFile] = useState<File | null>(null);
  const [savingProject, setSavingProject] = useState(false);

  // Business settings form state
  const [bizForm, setBizForm] = useState<BusinessSettings>(settings);
  const [savingBiz, setSavingBiz] = useState(false);
  const [seedingCatalog, setSeedingCatalog] = useState(false);

  useEffect(() => {
    setBizForm(settings);
  }, [settings]);

  useEffect(() => {
    setPayForm(paymentConfig);
  }, [paymentConfig]);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      if (currentUser) {
        setCheckingRole(true);
        const allowed = await checkIsAdminUser();
        setIsAdmin(allowed);
        setCheckingRole(false);
      } else {
        setIsAdmin(false);
      }
      setAuthReady(true);
    });
    return unsub;
  }, []);

  const loadProtectedData = useCallback(async () => {
    if (!isAdmin) return;
    setLoadingAdminData(true);
    try {
      const [ordList, enqList, proofList, vStats, vEvents] = await Promise.all([
        adminFetchOrders(),
        adminFetchEnquiries(),
        adminFetchPaymentProofs(),
        adminFetchVisitorStats(),
        adminFetchVisitorEvents(),
      ]);
      setOrders(ordList);
      setEnquiries(enqList);
      setPaymentProofs(proofList);
      setVisitorStats(vStats);
      setVisitorEvents(vEvents);
    } catch {
      setStatusBanner({
        type: 'error',
        text: 'Failed to load orders, visitors, payments, or enquiries. Please verify admin permissions.',
      });
    } finally {
      setLoadingAdminData(false);
    }
  }, [isAdmin]);

  useEffect(() => {
    if (authReady && isAdmin) {
      loadProtectedData();
    }
  }, [authReady, isAdmin, loadProtectedData]);

  const showToast = (type: 'success' | 'error', text: string) => {
    setStatusBanner({ type, text });
    setTimeout(() => {
      setStatusBanner((prev) => (prev?.text === text ? null : prev));
    }, 5000);
  };

  const handleSignIn = async () => {
    setStatusBanner(null);
    try {
      await signInWithGoogle();
    } catch (err) {
      const raw = err instanceof Error ? err.message : String(err);
      if (raw.includes('auth/unauthorized-domain') && typeof window !== 'undefined') {
        showToast(
          'error',
          `Domain "${window.location.hostname}" is not authorized yet. Add it in Firebase Console → Authentication → Settings → Authorized domains.`,
        );
      } else {
        showToast('error', 'Google sign-in was cancelled or blocked.');
      }
    }
  };

  const handleSeedCatalog = async () => {
    setSeedingCatalog(true);
    try {
      await seedDefaultCatalogToFirestore();
      await onRefreshPublicData();
      showToast('success', 'Default studio services, portfolio, and settings synced to database.');
    } catch {
      showToast('error', 'Could not sync default catalog to database.');
    } finally {
      setSeedingCatalog(false);
    }
  };

  const openOrderDetail = (order: OrderRecord) => {
    setSelectedOrder(order);
    setEditOrderStatus(order.status);
    setEditOrderNotes(order.adminNotes || '');
    setEditPaymentMethod(order.paymentMethod === 'Bank Transfer' ? 'Bank Transfer' : 'UPI / QR');
    setEditPaymentStatus(order.paymentStatus || 'Unpaid');
    setEditPaymentReference(order.paymentReference || '');
    setShowOrderSlip(false);
  };

  const handleSaveOrderUpdate = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedOrder) return;
    setSavingOrder(true);
    try {
      await adminUpdateOrder(
        selectedOrder.id,
        editOrderStatus,
        editOrderNotes,
        editPaymentMethod,
        editPaymentStatus,
        editPaymentReference,
      );
      setOrders((prev) =>
        prev.map((o) =>
          o.id === selectedOrder.id
            ? {
                ...o,
                status: editOrderStatus,
                adminNotes: editOrderNotes,
                paymentMethod: editPaymentMethod,
                paymentStatus: editPaymentStatus,
                paymentReference: editPaymentReference,
              }
            : o,
        ),
      );
      setSelectedOrder((prev) =>
        prev
          ? {
              ...prev,
              status: editOrderStatus,
              adminNotes: editOrderNotes,
              paymentMethod: editPaymentMethod,
              paymentStatus: editPaymentStatus,
              paymentReference: editPaymentReference,
            }
          : null,
      );
      showToast(
        'success',
        `Order ${selectedOrder.orderRef} updated (${editOrderStatus} · ${editPaymentStatus}).`,
      );
    } catch {
      showToast('error', 'Failed to update order status.');
    } finally {
      setSavingOrder(false);
    }
  };

  const handleDeleteOrder = async (order: OrderRecord) => {
    try {
      await adminDeleteOrder(order.id);
      setOrders((prev) => prev.filter((o) => o.id !== order.id));
      if (selectedOrder?.id === order.id) setSelectedOrder(null);
      showToast('success', `Order ${order.orderRef} removed.`);
    } catch {
      showToast('error', 'Failed to delete order.');
    }
  };

  const handleSavePaymentConfig = async (e: FormEvent) => {
    e.preventDefault();
    setSavingPayConfig(true);
    try {
      let finalQrUrl = payForm.qrImageUrl.trim();
      if (qrImageFile) {
        const validation = validateAttachmentFile(qrImageFile, true);
        if (validation) {
          showToast('error', validation);
          setSavingPayConfig(false);
          return;
        }
        const uploaded = await uploadStudioFile(
          qrImageFile,
          'portfolio_assets',
          'studio_payment_qr',
        );
        finalQrUrl = uploaded.url;
      }

      const nextConfig: PaymentConfig = {
        ...payForm,
        acceptWhatsAppPay: false,
        qrImageUrl: finalQrUrl,
      };
      await adminSavePaymentConfig(nextConfig);
      setPayForm(nextConfig);
      setQrImageFile(null);
      await onRefreshPublicData();
      showToast('success', 'Receive payment settings updated across customer checkout.');
    } catch {
      showToast('error', 'Failed to save payment settings.');
    } finally {
      setSavingPayConfig(false);
    }
  };

  const handleVerifyPaymentProof = async (
    proof: PaymentProofRecord,
    nextStatus: PaymentProofStatus,
  ) => {
    try {
      await adminUpdatePaymentProofStatus(proof.id, nextStatus);
      setPaymentProofs((prev) =>
        prev.map((item) => (item.id === proof.id ? { ...item, status: nextStatus } : item)),
      );

      if (nextStatus === 'Verified') {
        const linkedOrder = orders.find(
          (o) => o.id === proof.orderId || o.orderRef === proof.orderRef,
        );
        if (linkedOrder) {
          const resolvedMethod: PaymentMethod =
            proof.paymentMethod === 'Bank Transfer' ? 'Bank Transfer' : 'UPI / QR';
          await adminUpdateOrder(
            linkedOrder.id,
            linkedOrder.status,
            linkedOrder.adminNotes || '',
            resolvedMethod,
            'Paid',
            proof.transactionId,
          );
          setOrders((prev) =>
            prev.map((o) =>
              o.id === linkedOrder.id
                ? {
                    ...o,
                    paymentMethod: resolvedMethod,
                    paymentStatus: 'Paid',
                    paymentReference: proof.transactionId,
                  }
                : o,
            ),
          );
          if (selectedOrder?.id === linkedOrder.id) {
            setEditPaymentMethod(resolvedMethod);
            setEditPaymentStatus('Paid');
            setEditPaymentReference(proof.transactionId);
            setSelectedOrder((prev) =>
              prev
                ? {
                    ...prev,
                    paymentMethod: resolvedMethod,
                    paymentStatus: 'Paid',
                    paymentReference: proof.transactionId,
                  }
                : null,
            );
          }
        }
      }
      showToast(
        'success',
        nextStatus === 'Verified'
          ? `Payment for ${proof.orderRef} verified and order marked Paid.`
          : `Payment proof for ${proof.orderRef} marked ${nextStatus}.`,
      );
    } catch {
      showToast('error', 'Failed to update payment verification status.');
    }
  };

  const handleViewProofScreenshot = async (proof: PaymentProofRecord) => {
    if (!proof.screenshotUrl) return;
    setLoadingProofScreenshotId(proof.id);
    try {
      const resolvedUrl = await resolveAttachmentDataUrl(proof.screenshotUrl);
      const link = document.createElement('a');
      link.href = resolvedUrl;
      link.download = `${proof.orderRef}_payment_receipt`;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch {
      showToast('error', 'Unable to open payment screenshot.');
    } finally {
      setLoadingProofScreenshotId(null);
    }
  };

  const handleDownloadAttachment = async (order: OrderRecord) => {
    if (!order.attachmentUrl) return;
    setLoadingAttachment(true);
    try {
      const resolvedUrl = await resolveAttachmentDataUrl(order.attachmentUrl);
      const link = document.createElement('a');
      link.href = resolvedUrl;
      link.download = order.attachmentName || `${order.orderRef}_attachment`;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch {
      showToast('error', 'Unable to retrieve customer attachment.');
    } finally {
      setLoadingAttachment(false);
    }
  };

  const startNewService = () => {
    setIsNewService(true);
    setEditingService({
      id: generateId('svc'),
      title: '',
      category: 'Digital Services',
      shortDescription: '',
      fullDescription: '',
      priceInr: 50,
      deliveryTime: '24–48 Hours',
      features: ['Custom deliverable', 'Source files included'],
      imageUrl: DEFAULT_SERVICES[0].imageUrl,
      iconName: 'Briefcase',
      sortOrder: services.length + 1,
      active: true,
    });
    setSvcFeaturesText('Custom deliverable\nSource files included');
  };

  const startEditService = (svc: ServiceItem) => {
    setIsNewService(false);
    setEditingService({ ...svc });
    setSvcFeaturesText(svc.features.join('\n'));
  };

  const handleSaveService = async (e: FormEvent) => {
    e.preventDefault();
    if (!editingService) return;
    if (editingService.title.trim().length < 2) {
      showToast('error', 'Service title must be at least 2 characters.');
      return;
    }
    if (editingService.shortDescription.trim().length < 5) {
      showToast('error', 'Short description must be at least 5 characters.');
      return;
    }
    if (editingService.fullDescription.trim().length < 10) {
      showToast('error', 'Full description must be at least 10 characters.');
      return;
    }

    setSavingService(true);
    try {
      if (!isCatalogSeeded) {
        await seedDefaultCatalogToFirestore();
      }
      const features = svcFeaturesText
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean);
      await adminSaveService(
        {
          ...editingService,
          features: features.length > 0 ? features : ['Custom studio deliverable'],
        },
        isNewService,
      );
      await onRefreshPublicData();
      setEditingService(null);
      showToast('success', `Service "${editingService.title}" saved.`);
    } catch {
      showToast('error', 'Failed to save service. Please check all required fields.');
    } finally {
      setSavingService(false);
    }
  };

  const handleDeleteService = async (svc: ServiceItem) => {
    try {
      if (!isCatalogSeeded) {
        await seedDefaultCatalogToFirestore();
      }
      await adminDeleteService(svc.id);
      await onRefreshPublicData();
      showToast('success', `Service "${svc.title}" deleted.`);
    } catch {
      showToast('error', 'Failed to delete service.');
    }
  };

  const startNewProject = () => {
    setIsNewProject(true);
    setProjectImageFile(null);
    setEditingProject({
      id: generateId('port'),
      title: '',
      category: 'Poster Designs',
      clientName: '',
      summary: '',
      outcomeMetric: '',
      imageUrl: '/src/assets/images/portfolio_poster_ad_1797245503545.jpg',
      featured: false,
    });
  };

  const handleSaveProject = async (e: FormEvent) => {
    e.preventDefault();
    if (!editingProject) return;
    if (editingProject.title.trim().length < 2 || editingProject.clientName.trim().length < 2) {
      showToast('error', 'Please enter a valid project title and client name.');
      return;
    }
    if (editingProject.summary.trim().length < 5) {
      showToast('error', 'Please enter a project summary (at least 5 characters).');
      return;
    }

    setSavingProject(true);
    try {
      if (!isCatalogSeeded) {
        await seedDefaultCatalogToFirestore();
      }

      let finalImageUrl = editingProject.imageUrl;
      if (projectImageFile) {
        const validation = validateAttachmentFile(projectImageFile, true);
        if (validation) {
          showToast('error', validation);
          setSavingProject(false);
          return;
        }
        const uploaded = await uploadStudioFile(
          projectImageFile,
          'portfolio_assets',
          editingProject.id,
        );
        finalImageUrl = uploaded.url;
      }

      await adminSavePortfolioProject(
        {
          ...editingProject,
          imageUrl: finalImageUrl,
        },
        isNewProject,
      );
      await onRefreshPublicData();
      setEditingProject(null);
      setProjectImageFile(null);
      showToast('success', `Portfolio project "${editingProject.title}" published.`);
    } catch {
      showToast('error', 'Failed to save portfolio project.');
    } finally {
      setSavingProject(false);
    }
  };

  const handleDeleteProject = async (project: PortfolioProject) => {
    try {
      if (!isCatalogSeeded) {
        await seedDefaultCatalogToFirestore();
      }
      await adminDeletePortfolioProject(project.id);
      await onRefreshPublicData();
      showToast('success', `Project "${project.title}" removed.`);
    } catch {
      showToast('error', 'Failed to remove portfolio project.');
    }
  };

  const handleEnquiryStatus = async (enq: EnquiryRecord, status: EnquiryStatus) => {
    try {
      await adminUpdateEnquiryStatus(enq.id, status);
      setEnquiries((prev) => prev.map((item) => (item.id === enq.id ? { ...item, status } : item)));
      showToast('success', `Enquiry marked as ${status}.`);
    } catch {
      showToast('error', 'Failed to update enquiry status.');
    }
  };

  const handleDeleteEnquiry = async (enq: EnquiryRecord) => {
    try {
      await adminDeleteEnquiry(enq.id);
      setEnquiries((prev) => prev.filter((item) => item.id !== enq.id));
      showToast('success', 'Enquiry deleted.');
    } catch {
      showToast('error', 'Failed to delete enquiry.');
    }
  };

  const handleSaveBusinessSettings = async (e: FormEvent) => {
    e.preventDefault();
    setSavingBiz(true);
    try {
      await adminSaveBusinessSettings(bizForm);
      await onRefreshPublicData();
      showToast('success', 'Business information updated across the studio website.');
    } catch {
      showToast('error', 'Failed to save business settings.');
    } finally {
      setSavingBiz(false);
    }
  };

  if (!authReady || checkingRole) {
    return (
      <section className="min-h-[75vh] bg-[#101010] flex items-center justify-center p-6">
        <div className="flex items-center gap-3 text-neutral-300 text-sm">
          <Loader2 className="w-5 h-5 animate-spin text-[#D4AF37]" />
          <span>Verifying studio credentials...</span>
        </div>
      </section>
    );
  }

  if (!user) {
    return (
      <section className="min-h-[75vh] bg-[#101010] flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-[#1C1C1C] border border-white/10 rounded-xl p-8 text-center">
          <div className="w-12 h-12 mx-auto mb-5 rounded-xl bg-[#D4AF37]/10 border border-[#D4AF37]/40 flex items-center justify-center">
            <Lock className="w-5 h-5 text-[#D4AF37]" />
          </div>
          <p className="text-xs tracking-widest uppercase text-[#D4AF37] mb-2">
            Protected Workspace
          </p>
          <h1 className="font-display text-3xl font-semibold text-white mb-3">
            Studio Admin Dashboard
          </h1>
          <p className="text-sm text-neutral-300 leading-relaxed mb-7">
            Sign in with your verified administrator Google account to manage orders, pricing,
            portfolio projects, and business details.
          </p>
          {statusBanner && (
            <div className="mb-5 p-3 rounded-lg bg-red-500/10 border border-red-500/40 text-xs text-red-200">
              {statusBanner.text}
            </div>
          )}
          <button
            type="button"
            onClick={handleSignIn}
            className="w-full inline-flex items-center justify-center gap-3 py-3 px-5 bg-white text-[#1F1F1F] font-medium text-sm rounded-lg hover:bg-neutral-100 transition-colors cursor-pointer"
          >
            <svg className="w-5 h-5 shrink-0" viewBox="0 0 48 48" aria-hidden="true">
              <path
                fill="#EA4335"
                d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
              />
              <path
                fill="#4285F4"
                d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
              />
              <path
                fill="#FBBC05"
                d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
              />
              <path
                fill="#34A853"
                d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
              />
            </svg>
            <span>Sign in with Google</span>
          </button>
        </div>
      </section>
    );
  }

  if (!isAdmin) {
    return (
      <section className="min-h-[75vh] bg-[#101010] flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-[#1C1C1C] border border-red-500/30 rounded-xl p-8 text-center">
          <div className="w-12 h-12 mx-auto mb-5 rounded-xl bg-red-500/10 border border-red-500/30 flex items-center justify-center">
            <ShieldAlert className="w-6 h-6 text-red-400" />
          </div>
          <h1 className="font-display text-3xl font-semibold text-white mb-3">
            Access Restricted
          </h1>
          <p className="text-sm text-neutral-300 leading-relaxed mb-6">
            Signed in as <span className="text-white font-medium">{user.email}</span>. This
            account does not have administrator permissions for {settings.businessName}.
          </p>
          <button
            type="button"
            onClick={() => logOut()}
            className="px-6 py-2.5 bg-[#101010] border border-white/15 text-sm font-medium text-white rounded-lg hover:border-[#D4AF37] cursor-pointer"
          >
            Sign Out
          </button>
        </div>
      </section>
    );
  }

  const filteredOrders =
    orderStatusFilter === 'All'
      ? orders
      : orders.filter((o) => o.status === orderStatusFilter);

  return (
    <section className="py-10 lg:py-14 bg-[#101010] min-h-[82vh]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Admin Top Summary Bar */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 mb-8 border-b border-white/10">
          <div>
            <p className="text-xs font-medium tracking-[0.2em] text-[#D4AF37] uppercase mb-1">
              {settings.businessName} · Admin Console
            </p>
            <h1 className="font-display text-3xl sm:text-4xl font-semibold text-white">
              Studio Operations
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {!isCatalogSeeded && (
              <button
                type="button"
                onClick={handleSeedCatalog}
                disabled={seedingCatalog}
                className="inline-flex items-center gap-2 px-4 py-2 bg-[#D4AF37]/15 border border-[#D4AF37]/50 text-[#D4AF37] text-xs font-semibold rounded-lg hover:bg-[#D4AF37]/25 cursor-pointer"
              >
                {seedingCatalog ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Database className="w-3.5 h-3.5" />
                )}
                <span>Sync Default Catalog to Cloud</span>
              </button>
            )}

            <button
              type="button"
              onClick={async () => {
                const publicUrl = getDefaultShareWebsiteUrl();
                try {
                  await navigator.clipboard.writeText(publicUrl);
                  showToast('success', `Public customer link copied: ${publicUrl}`);
                } catch {
                  setActiveTab('mail');
                }
              }}
              className="inline-flex items-center gap-2 px-3.5 py-2 bg-[#1C1C1C] border border-[#D4AF37]/50 text-[#D4AF37] text-xs font-semibold rounded-lg hover:bg-[#D4AF37]/15 cursor-pointer whitespace-nowrap shrink-0"
            >
              <Copy className="w-3.5 h-3.5" />
              <span>Copy Customer Link</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('mail')}
              className="inline-flex items-center gap-2 px-4 py-2 bg-[#D4AF37] text-[#101010] text-xs font-semibold rounded-lg hover:bg-[#E5C76B] cursor-pointer whitespace-nowrap shrink-0"
            >
              <Mail className="w-3.5 h-3.5" />
              <span>Mail Website Access</span>
            </button>

            <button
              type="button"
              onClick={loadProtectedData}
              disabled={loadingAdminData}
              className="inline-flex items-center gap-2 px-3.5 py-2 bg-[#1C1C1C] border border-white/15 text-xs font-medium text-neutral-200 rounded-lg hover:border-[#D4AF37] cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loadingAdminData ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>

            <button
              type="button"
              onClick={() => logOut()}
              className="inline-flex items-center gap-2 px-3.5 py-2 bg-[#1C1C1C] border border-white/15 text-xs font-medium text-neutral-300 rounded-lg hover:text-white cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>

        {/* KPI Overview Strip */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4 mb-8">
          <button
            type="button"
            onClick={() => setActiveTab('visitors')}
            className="bg-[#1C1C1C] border border-[#D4AF37]/40 rounded-xl p-5 text-left hover:border-[#D4AF37] transition-colors cursor-pointer"
          >
            <p className="text-xs text-neutral-400">Website Visitors</p>
            <p className="font-display text-3xl font-semibold text-[#D4AF37] mt-1 tabular-nums">
              {visitorStats
                .reduce((sum, s) => sum + (Number(s.visits) || 0), 0)
                .toLocaleString('en-IN')}
            </p>
          </button>
          <div className="bg-[#1C1C1C] border border-white/10 rounded-xl p-5">
            <p className="text-xs text-neutral-400">Total Orders</p>
            <p className="font-display text-3xl font-semibold text-white mt-1 tabular-nums">
              {orders.length}
            </p>
          </div>
          <div className="bg-[#1C1C1C] border border-white/10 rounded-xl p-5">
            <p className="text-xs text-neutral-400">Pending Orders</p>
            <p className="font-display text-3xl font-semibold text-[#D4AF37] mt-1 tabular-nums">
              {orders.filter((o) => o.status === 'Pending').length}
            </p>
          </div>
          <div className="bg-[#1C1C1C] border border-white/10 rounded-xl p-5">
            <p className="text-xs text-neutral-400">Active Services</p>
            <p className="font-display text-3xl font-semibold text-white mt-1 tabular-nums">
              {services.filter((s) => s.active).length}
            </p>
          </div>
          <div className="bg-[#1C1C1C] border border-white/10 rounded-xl p-5">
            <p className="text-xs text-neutral-400">New Enquiries</p>
            <p className="font-display text-3xl font-semibold text-white mt-1 tabular-nums">
              {enquiries.filter((e) => e.status === 'New').length}
            </p>
          </div>
        </div>

        {statusBanner && (
          <div
            role="status"
            className={`mb-6 p-4 rounded-lg border flex items-center gap-3 text-sm ${
              statusBanner.type === 'success'
                ? 'bg-emerald-500/10 border-emerald-500/40 text-emerald-200'
                : 'bg-red-500/10 border-red-500/40 text-red-200'
            }`}
          >
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{statusBanner.text}</span>
          </div>
        )}

        {/* Admin Tab Bar */}
        <div className="flex flex-wrap items-center gap-1.5 p-1.5 bg-[#1C1C1C] border border-white/10 rounded-xl mb-8">
          {(
            [
              { id: 'orders', label: 'Orders', icon: Package },
              { id: 'visitors', label: 'Visitors', icon: BarChart3 },
              { id: 'payments', label: 'Receive Payments', icon: QrCode },
              { id: 'mail', label: 'Mail Website Access', icon: Mail },
              { id: 'services', label: 'Services & Pricing', icon: Briefcase },
              { id: 'portfolio', label: 'Portfolio', icon: FolderKanban },
              { id: 'enquiries', label: 'Enquiries', icon: Inbox },
              { id: 'business', label: 'Business Info', icon: Settings },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-2 px-4 py-2.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-[#D4AF37] text-[#101010] font-semibold'
                    : 'text-neutral-300 hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* TAB 1: ORDERS */}
        {activeTab === 'orders' && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-1.5">
                {(['All', ...ORDER_STATUSES] as const).map((status) => (
                  <button
                    key={status}
                    type="button"
                    onClick={() => setOrderStatusFilter(status)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
                      orderStatusFilter === status
                        ? 'bg-[#D4AF37]/20 border-[#D4AF37] text-[#D4AF37]'
                        : 'bg-[#1C1C1C] border-white/10 text-neutral-300 hover:text-white'
                    }`}
                  >
                    {status}
                  </button>
                ))}
              </div>
              <p className="text-xs text-neutral-400 tabular-nums">
                Showing {filteredOrders.length} orders
              </p>
            </div>

            {filteredOrders.length === 0 ? (
              <div className="bg-[#1C1C1C] border border-white/10 rounded-xl p-10 text-center text-sm text-neutral-400">
                No orders found for this filter yet.
              </div>
            ) : (
              <div className="bg-[#1C1C1C] border border-white/10 rounded-xl overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-white/10 text-xs text-neutral-400">
                      <th className="py-3.5 px-4 font-medium">Reference</th>
                      <th className="py-3.5 px-4 font-medium">Customer</th>
                      <th className="py-3.5 px-4 font-medium">Service</th>
                      <th className="py-3.5 px-4 font-medium">Payment</th>
                      <th className="py-3.5 px-4 font-medium">Deadline</th>
                      <th className="py-3.5 px-4 font-medium">Status</th>
                      <th className="py-3.5 px-4 font-medium text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/10 text-sm">
                    {filteredOrders.map((ord) => (
                      <tr key={ord.id} className="hover:bg-white/[0.02]">
                        <td className="py-3.5 px-4 font-mono-data text-xs text-[#D4AF37] whitespace-nowrap">
                          {ord.orderRef}
                        </td>
                        <td className="py-3.5 px-4">
                          <p className="font-medium text-white">{ord.customerName}</p>
                          <p className="text-xs text-neutral-400 tabular-nums">
                            {ord.mobile} · {ord.email}
                          </p>
                        </td>
                        <td className="py-3.5 px-4">
                          <p className="text-neutral-200">{ord.serviceTitle}</p>
                          <p className="text-xs text-neutral-400 tabular-nums">
                            ₹{ord.servicePriceInr.toLocaleString('en-IN')}
                          </p>
                        </td>
                        <td className="py-3.5 px-4 text-xs whitespace-nowrap">
                          <p
                            className={`font-medium ${
                              ord.paymentStatus === 'Paid'
                                ? 'text-emerald-400'
                                : ord.paymentStatus === 'Verification Pending'
                                  ? 'text-[#D4AF37]'
                                  : 'text-neutral-300'
                            }`}
                          >
                            {ord.paymentStatus || 'Unpaid'}
                          </p>
                          <p className="text-neutral-400">
                            {ord.paymentMethod || 'UPI / QR'}
                          </p>
                        </td>
                        <td className="py-3.5 px-4 text-xs text-neutral-300 tabular-nums whitespace-nowrap">
                          {ord.requiredDeadline}
                        </td>
                        <td className="py-3.5 px-4 text-xs font-medium text-white whitespace-nowrap">
                          {ord.status}
                        </td>
                        <td className="py-3.5 px-4 text-right whitespace-nowrap space-x-2">
                          <button
                            type="button"
                            onClick={() => openOrderDetail(ord)}
                            className="px-3 py-1.5 text-xs font-medium bg-[#101010] border border-white/15 text-white rounded-lg hover:border-[#D4AF37] cursor-pointer"
                          >
                            Manage
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteOrder(ord)}
                            aria-label={`Delete order ${ord.orderRef}`}
                            className="p-1.5 text-neutral-400 hover:text-red-400 cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4 inline" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {/* Selected Order Inspector */}
            {selectedOrder && (
              <div className="bg-[#1C1C1C] border border-[#D4AF37]/40 rounded-xl p-6 sm:p-8">
                <div className="flex flex-wrap items-start justify-between gap-4 pb-5 mb-6 border-b border-white/10">
                  <div>
                    <p className="font-mono-data text-xs text-[#D4AF37] mb-1">
                      {selectedOrder.orderRef} · Created {formatDate(selectedOrder.createdAt)}
                    </p>
                    <h3 className="font-display text-2xl font-semibold text-white">
                      {selectedOrder.customerName} — {selectedOrder.serviceTitle}
                    </h3>
                  </div>
                  <div className="flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={() => setShowOrderSlip((prev) => !prev)}
                      className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
                        showOrderSlip
                          ? 'bg-white text-[#101010] border-white'
                          : 'bg-[#101010] border-[#D4AF37]/60 text-[#D4AF37] hover:bg-[#D4AF37]/15'
                      }`}
                    >
                      <FileText className="w-3.5 h-3.5" />
                      <span>{showOrderSlip ? 'Hide Company Slip' : 'Company Slip'}</span>
                    </button>
                    <a
                      href={formatWhatsAppUrl(
                        selectedOrder.mobile,
                        `Hello ${selectedOrder.customerName}, regarding your order ${selectedOrder.orderRef} (${selectedOrder.serviceTitle}) with ${settings.businessName}:`,
                      )}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 px-4 py-2 bg-[#D4AF37] text-[#101010] text-xs font-semibold rounded-lg hover:bg-[#E5C76B]"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      <span>WhatsApp Customer</span>
                    </a>
                    <button
                      type="button"
                      onClick={() => setSelectedOrder(null)}
                      className="px-3 py-2 text-xs text-neutral-400 hover:text-white cursor-pointer"
                    >
                      Close
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                  <div className="lg:col-span-7 space-y-4">
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 text-xs">
                      <div>
                        <p className="text-neutral-400">Mobile</p>
                        <p className="font-mono-data text-white mt-0.5">{selectedOrder.mobile}</p>
                      </div>
                      <div>
                        <p className="text-neutral-400">Email</p>
                        <p className="text-white mt-0.5 break-all">{selectedOrder.email}</p>
                      </div>
                      <div>
                        <p className="text-neutral-400">Deadline</p>
                        <p className="text-white mt-0.5 tabular-nums">
                          {selectedOrder.requiredDeadline}
                        </p>
                      </div>
                      <div>
                        <p className="text-neutral-400">Price</p>
                        <p className="text-[#D4AF37] font-semibold mt-0.5 tabular-nums">
                          ₹{selectedOrder.servicePriceInr.toLocaleString('en-IN')}
                        </p>
                      </div>
                      <div>
                        <p className="text-neutral-400">Payment Method</p>
                        <p className="text-white mt-0.5">
                          {selectedOrder.paymentMethod || 'UPI / QR'}
                        </p>
                      </div>
                      <div>
                        <p className="text-neutral-400">Payment Status</p>
                        <p className="text-white mt-0.5">
                          {selectedOrder.paymentStatus || 'Unpaid'}
                        </p>
                      </div>
                    </div>

                    <div>
                      <p className="text-xs text-neutral-400 mb-1">Project Description</p>
                      <p className="text-sm text-neutral-200 bg-[#101010] border border-white/10 rounded-lg p-4 whitespace-pre-wrap leading-relaxed">
                        {selectedOrder.projectDescription}
                      </p>
                    </div>

                    {selectedOrder.attachmentUrl && (
                      <div className="flex items-center justify-between gap-4 p-3.5 bg-[#101010] border border-white/10 rounded-lg">
                        <div className="min-w-0">
                          <p className="text-xs text-neutral-400">Customer Attachment</p>
                          <p className="text-xs text-white truncate">
                            {selectedOrder.attachmentName || 'Uploaded File'} (
                            {Math.round(selectedOrder.attachmentSize / 1024)} KB)
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleDownloadAttachment(selectedOrder)}
                          disabled={loadingAttachment}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#1C1C1C] border border-[#D4AF37]/40 text-[#D4AF37] text-xs font-medium rounded-lg hover:bg-[#D4AF37] hover:text-[#101010] transition-colors cursor-pointer shrink-0"
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>{loadingAttachment ? 'Loading...' : 'Download'}</span>
                        </button>
                      </div>
                    )}

                    {/* Submitted Payment Proofs linked to this order */}
                    {paymentProofs.some(
                      (p) =>
                        p.orderId === selectedOrder.id || p.orderRef === selectedOrder.orderRef,
                    ) && (
                      <div className="bg-[#101010] border border-[#D4AF37]/30 rounded-lg p-4 space-y-3">
                        <p className="text-xs font-medium uppercase tracking-wider text-[#D4AF37]">
                          Submitted Payment Proofs
                        </p>
                        {paymentProofs
                          .filter(
                            (p) =>
                              p.orderId === selectedOrder.id ||
                              p.orderRef === selectedOrder.orderRef,
                          )
                          .map((proof) => (
                            <div
                              key={proof.id}
                              className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-white/10 first:border-t-0 first:pt-0 text-xs"
                            >
                              <div>
                                <p className="text-white font-medium">
                                  UTR: <span className="font-mono-data">{proof.transactionId}</span>{' '}
                                  · ₹{proof.amountInr.toLocaleString('en-IN')}
                                </p>
                                <p className="text-neutral-400">
                                  {proof.payerName} · {proof.paymentMethod} · {proof.status}
                                </p>
                              </div>
                              <div className="flex items-center gap-2">
                                {proof.screenshotUrl && (
                                  <button
                                    type="button"
                                    onClick={() => handleViewProofScreenshot(proof)}
                                    disabled={loadingProofScreenshotId === proof.id}
                                    className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-[#1C1C1C] border border-white/15 text-neutral-200 rounded hover:border-[#D4AF37] cursor-pointer"
                                  >
                                    <Eye className="w-3.5 h-3.5" />
                                    <span>Receipt</span>
                                  </button>
                                )}
                                {proof.status !== 'Verified' && (
                                  <button
                                    type="button"
                                    onClick={() => handleVerifyPaymentProof(proof, 'Verified')}
                                    className="px-2.5 py-1.5 bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 font-medium rounded hover:bg-emerald-500/30 cursor-pointer"
                                  >
                                    Verify & Mark Paid
                                  </button>
                                )}
                              </div>
                            </div>
                          ))}
                      </div>
                    )}
                  </div>

                  <form onSubmit={handleSaveOrderUpdate} className="lg:col-span-5 space-y-4">
                    <div>
                      <label
                        htmlFor="adm-ord-status"
                        className="block text-xs font-medium text-neutral-300 mb-1.5"
                      >
                        Order Status
                      </label>
                      <select
                        id="adm-ord-status"
                        value={editOrderStatus}
                        onChange={(e) => setEditOrderStatus(e.target.value as OrderStatus)}
                        className="w-full px-3.5 py-2.5 bg-[#101010] border border-white/15 rounded-lg text-sm text-white focus:outline-none focus:border-[#D4AF37]"
                      >
                        {ORDER_STATUSES.map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label
                          htmlFor="adm-ord-pay-method"
                          className="block text-xs font-medium text-neutral-300 mb-1.5"
                        >
                          Payment Method
                        </label>
                        <select
                          id="adm-ord-pay-method"
                          value={editPaymentMethod}
                          onChange={(e) => setEditPaymentMethod(e.target.value as PaymentMethod)}
                          className="w-full px-3 py-2.5 bg-[#101010] border border-white/15 rounded-lg text-xs text-white focus:outline-none focus:border-[#D4AF37]"
                        >
                          {PAYMENT_METHODS.map((m) => (
                            <option key={m} value={m}>
                              {m}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label
                          htmlFor="adm-ord-pay-status"
                          className="block text-xs font-medium text-neutral-300 mb-1.5"
                        >
                          Payment Status
                        </label>
                        <select
                          id="adm-ord-pay-status"
                          value={editPaymentStatus}
                          onChange={(e) => setEditPaymentStatus(e.target.value as PaymentStatus)}
                          className="w-full px-3 py-2.5 bg-[#101010] border border-white/15 rounded-lg text-xs text-white focus:outline-none focus:border-[#D4AF37]"
                        >
                          {PAYMENT_STATUSES.map((ps) => (
                            <option key={ps} value={ps}>
                              {ps}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="adm-ord-pay-ref"
                        className="block text-xs font-medium text-neutral-300 mb-1.5"
                      >
                        Payment Reference / UTR ID
                      </label>
                      <input
                        id="adm-ord-pay-ref"
                        type="text"
                        value={editPaymentReference}
                        onChange={(e) => setEditPaymentReference(e.target.value)}
                        placeholder="e.g. 429812345678"
                        className="w-full px-3.5 py-2.5 bg-[#101010] border border-white/15 rounded-lg text-sm text-white font-mono-data focus:outline-none focus:border-[#D4AF37]"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="adm-ord-notes"
                        className="block text-xs font-medium text-neutral-300 mb-1.5"
                      >
                        Internal Admin Notes
                      </label>
                      <textarea
                        id="adm-ord-notes"
                        rows={3}
                        value={editOrderNotes}
                        onChange={(e) => setEditOrderNotes(e.target.value)}
                        placeholder="Add quote notes, milestones, or delivery link references..."
                        className="w-full px-3.5 py-2.5 bg-[#101010] border border-white/15 rounded-lg text-sm text-white focus:outline-none focus:border-[#D4AF37]"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={savingOrder}
                      className="w-full py-2.5 px-5 bg-[#D4AF37] text-[#101010] font-semibold text-sm rounded-lg hover:bg-[#E5C76B] disabled:opacity-60 cursor-pointer"
                    >
                      {savingOrder ? 'Saving...' : 'Update Order'}
                    </button>
                  </form>
                </div>

                {showOrderSlip && (
                  <div className="mt-6 pt-6 border-t border-white/10">
                    <CompanySlip
                      slip={{
                        orderRef: selectedOrder.orderRef,
                        slipNumber: `SLIP-${selectedOrder.orderRef}`,
                        customerName: selectedOrder.customerName,
                        mobile: selectedOrder.mobile,
                        email: selectedOrder.email,
                        serviceTitle: selectedOrder.serviceTitle,
                        amountInr: selectedOrder.servicePriceInr,
                        deadline: selectedOrder.requiredDeadline,
                        paymentMethod:
                          selectedOrder.paymentMethod === 'Bank Transfer'
                            ? 'Bank Transfer'
                            : 'UPI / QR',
                        paymentStatus: selectedOrder.paymentStatus || 'Verification Pending',
                        paymentReference: selectedOrder.paymentReference || 'Studio Recorded',
                        issuedAt: formatDate(selectedOrder.createdAt),
                        verificationSummary:
                          selectedOrder.status === 'Completed'
                            ? 'Order completed and official studio slip issued.'
                            : undefined,
                      }}
                      settings={settings}
                      upiId={paymentConfig.upiId}
                    />
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* TAB 1B: RECEIVE PAYMENTS */}
        {activeTab === 'payments' && (
          <div className="space-y-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              <form
                onSubmit={handleSavePaymentConfig}
                className="lg:col-span-8 bg-[#1C1C1C] border border-white/10 rounded-xl p-6 sm:p-8 space-y-6"
              >
                <div>
                  <h3 className="font-display text-2xl font-semibold text-white">
                    Receive Payment Settings
                  </h3>
                  <p className="text-xs text-neutral-400 mt-1">
                    Configure your UPI ID, PhonePe/GPay/Paytm number, custom QR image, and bank
                    account details shown to customers when they place an order.
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-4 p-4 bg-[#101010] border border-white/10 rounded-lg">
                  <div className="flex flex-wrap gap-5">
                    <label className="inline-flex items-center gap-2 text-xs text-neutral-200 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={payForm.acceptUpi}
                        onChange={(e) => setPayForm({ ...payForm, acceptUpi: e.target.checked })}
                        className="accent-[#D4AF37]"
                      />
                      <span>Accept UPI / QR Payments</span>
                    </label>
                    <label className="inline-flex items-center gap-2 text-xs text-neutral-200 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={payForm.acceptBankTransfer}
                        onChange={(e) =>
                          setPayForm({ ...payForm, acceptBankTransfer: e.target.checked })
                        }
                        className="accent-[#D4AF37]"
                      />
                      <span>Accept Bank Transfer (NEFT/IMPS)</span>
                    </label>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-[11px] text-neutral-400">Prepaid Only (COD Disabled)</span>
                    <button
                      type="button"
                      onClick={() => {
                        setPayForm({ ...DEFAULT_PAYMENT_CONFIG });
                        setQrImageFile(null);
                      }}
                      className="px-3 py-1.5 bg-[#1C1C1C] border border-[#D4AF37]/50 text-[#D4AF37] text-xs font-medium rounded-lg hover:bg-[#D4AF37]/15 cursor-pointer whitespace-nowrap shrink-0"
                    >
                      Apply Navi QR Defaults
                    </button>
                  </div>
                </div>

                <div className="space-y-4">
                  <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-[#D4AF37]">
                    <Smartphone className="w-4 h-4" />
                    <span>UPI & Mobile Payments</span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-xs text-neutral-300 mb-1">
                        UPI ID (VPA) for Instant QR
                      </label>
                      <input
                        type="text"
                        value={payForm.upiId}
                        onChange={(e) => setPayForm({ ...payForm, upiId: e.target.value })}
                        placeholder="e.g. gowtham@okaxis"
                        className="w-full px-3.5 py-2.5 bg-[#101010] border border-white/15 rounded-lg text-sm text-white font-mono-data"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-neutral-300 mb-1">
                        Payee / Studio Display Name
                      </label>
                      <input
                        type="text"
                        value={payForm.upiName}
                        onChange={(e) => setPayForm({ ...payForm, upiName: e.target.value })}
                        placeholder="GOWTHAM DIGITAL STUDIOS"
                        className="w-full px-3.5 py-2.5 bg-[#101010] border border-white/15 rounded-lg text-sm text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-neutral-300 mb-1">
                        PhonePe / GPay / Paytm Number
                      </label>
                      <input
                        type="text"
                        value={payForm.upiPhone}
                        onChange={(e) => setPayForm({ ...payForm, upiPhone: e.target.value })}
                        placeholder="+91 7022994180"
                        className="w-full px-3.5 py-2.5 bg-[#101010] border border-white/15 rounded-lg text-sm text-white font-mono-data"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
                    <div>
                      <label className="block text-xs text-neutral-300 mb-1">
                        Upload Custom UPI QR Image (Optional)
                      </label>
                      <label className="flex items-center gap-2 px-3.5 py-2.5 bg-[#101010] border border-white/15 rounded-lg text-xs text-neutral-200 cursor-pointer hover:border-[#D4AF37]">
                        <Upload className="w-4 h-4 text-[#D4AF37]" />
                        <span className="truncate">
                          {qrImageFile ? qrImageFile.name : 'Choose QR Screenshot (PNG/JPG)'}
                        </span>
                        <input
                          type="file"
                          accept=".png,.jpg,.jpeg,.webp"
                          onChange={(e) => setQrImageFile(e.target.files?.[0] || null)}
                          className="sr-only"
                        />
                      </label>
                    </div>
                    <div>
                      <label className="block text-xs text-neutral-300 mb-1">
                        Or Custom QR URL
                      </label>
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          value={payForm.qrImageUrl}
                          onChange={(e) => setPayForm({ ...payForm, qrImageUrl: e.target.value })}
                          placeholder="Leave blank to auto-generate QR from UPI ID"
                          className="w-full px-3.5 py-2.5 bg-[#101010] border border-white/15 rounded-lg text-sm text-white"
                        />
                        {payForm.qrImageUrl && (
                          <button
                            type="button"
                            onClick={() => {
                              setPayForm({ ...payForm, qrImageUrl: '' });
                              setQrImageFile(null);
                            }}
                            className="px-3 py-2.5 text-xs bg-[#101010] border border-white/15 text-neutral-300 rounded-lg hover:text-white whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            Clear
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="space-y-4 pt-2 border-t border-white/10">
                  <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-[#D4AF37]">
                    <Building2 className="w-4 h-4" />
                    <span>Bank Account Details (IMPS / NEFT)</span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs text-neutral-300 mb-1">
                        Account Holder Name
                      </label>
                      <input
                        type="text"
                        value={payForm.bankAccountName}
                        onChange={(e) =>
                          setPayForm({ ...payForm, bankAccountName: e.target.value })
                        }
                        placeholder="Gowtham Kumar"
                        className="w-full px-3.5 py-2.5 bg-[#101010] border border-white/15 rounded-lg text-sm text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-neutral-300 mb-1">Bank Name</label>
                      <input
                        type="text"
                        value={payForm.bankName}
                        onChange={(e) => setPayForm({ ...payForm, bankName: e.target.value })}
                        placeholder="e.g. HDFC Bank / SBI"
                        className="w-full px-3.5 py-2.5 bg-[#101010] border border-white/15 rounded-lg text-sm text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-neutral-300 mb-1">
                        Account Number
                      </label>
                      <input
                        type="text"
                        value={payForm.bankAccountNumber}
                        onChange={(e) =>
                          setPayForm({ ...payForm, bankAccountNumber: e.target.value })
                        }
                        placeholder="Enter bank account number"
                        className="w-full px-3.5 py-2.5 bg-[#101010] border border-white/15 rounded-lg text-sm text-white font-mono-data"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-neutral-300 mb-1">IFSC Code</label>
                      <input
                        type="text"
                        value={payForm.bankIfsc}
                        onChange={(e) =>
                          setPayForm({ ...payForm, bankIfsc: e.target.value.toUpperCase() })
                        }
                        placeholder="e.g. HDFC0001234"
                        className="w-full px-3.5 py-2.5 bg-[#101010] border border-white/15 rounded-lg text-sm text-white font-mono-data uppercase"
                      />
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-xs text-neutral-300 mb-1">
                    Checkout Payment Instructions
                  </label>
                  <textarea
                    rows={2}
                    value={payForm.paymentInstructions}
                    onChange={(e) =>
                      setPayForm({ ...payForm, paymentInstructions: e.target.value })
                    }
                    className="w-full px-3.5 py-2.5 bg-[#101010] border border-white/15 rounded-lg text-sm text-white"
                  />
                </div>

                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={savingPayConfig}
                    className="px-6 py-3 bg-[#D4AF37] text-[#101010] font-semibold text-sm rounded-lg hover:bg-[#E5C76B] disabled:opacity-60 cursor-pointer"
                  >
                    {savingPayConfig ? 'Saving...' : 'Save Payment Settings'}
                  </button>
                </div>
              </form>

              {/* Live QR Preview */}
              <div className="lg:col-span-4 bg-[#1C1C1C] border border-[#D4AF37]/30 rounded-xl p-6 text-center space-y-4">
                <div className="inline-flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-[#D4AF37]">
                  <CreditCard className="w-4 h-4" />
                  <span>Live Customer QR Preview</span>
                </div>
                <p className="text-xs text-neutral-400">
                  Preview for a ₹50 studio order:
                </p>

                {payForm.qrImageUrl || payForm.upiId.trim() ? (
                  <div className="flex flex-col items-center gap-3">
                    <UpiQrCode
                      upiLink={
                        payForm.upiId.trim()
                          ? buildUpiDeepLink(
                              payForm.upiId.trim(),
                              payForm.upiName || settings.businessName,
                              50,
                              'GDS-SAMPLE',
                            )
                          : undefined
                      }
                      customQrUrl={payForm.qrImageUrl || undefined}
                      label="Customer Payment QR Preview"
                    />
                    <div className="text-xs text-neutral-300 space-y-0.5">
                      <p className="font-semibold text-white">
                        {payForm.upiName || settings.businessName}
                      </p>
                      {payForm.upiId && (
                        <p className="font-mono-data text-[#D4AF37]">{payForm.upiId}</p>
                      )}
                      {payForm.upiPhone && (
                        <p className="font-mono-data text-neutral-400">{payForm.upiPhone}</p>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="py-10 px-4 bg-[#101010] border border-dashed border-white/15 rounded-xl text-xs text-neutral-400 leading-relaxed">
                    Enter your UPI ID (for example <span className="text-white">name@okaxis</span>)
                    or upload a custom PhonePe/GPay QR screenshot to activate scannable QR checkout.
                  </div>
                )}
              </div>
            </div>

            {/* Customer Submitted Payment Proofs */}
            <div className="bg-[#1C1C1C] border border-white/10 rounded-xl p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="font-display text-2xl font-semibold text-white">
                    Submitted Payment Confirmations
                  </h3>
                  <p className="text-xs text-neutral-400">
                    Verify customer UTR numbers & payment receipts to mark orders Paid.
                  </p>
                </div>
                <p className="text-xs text-neutral-400 tabular-nums">
                  {paymentProofs.filter((p) => p.status === 'Pending Verification').length} pending
                  verification
                </p>
              </div>

              {paymentProofs.length === 0 ? (
                <div className="py-8 text-center text-sm text-neutral-400 bg-[#101010] border border-white/10 rounded-lg">
                  No customer payment confirmations submitted yet.
                </div>
              ) : (
                <div className="space-y-3">
                  {paymentProofs.map((proof) => (
                    <div
                      key={proof.id}
                      className="p-4 bg-[#101010] border border-white/10 rounded-xl flex flex-col md:flex-row md:items-center justify-between gap-4"
                    >
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2 text-xs text-neutral-400">
                          <span className="font-mono-data text-[#D4AF37]">{proof.orderRef}</span>
                          <span aria-hidden="true">·</span>
                          <span
                            className={
                              proof.status === 'Verified'
                                ? 'text-emerald-400 font-medium'
                                : proof.status === 'Rejected'
                                  ? 'text-red-400 font-medium'
                                  : 'text-[#D4AF37] font-medium'
                            }
                          >
                            {proof.status}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{formatDate(proof.createdAt)}</span>
                        </div>
                        <p className="text-sm font-medium text-white">
                          {proof.payerName} paid ₹{proof.amountInr.toLocaleString('en-IN')} via{' '}
                          {proof.paymentMethod}
                        </p>
                        <p className="text-xs text-neutral-400 font-mono-data">
                          UTR / Ref: {proof.transactionId}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        {proof.screenshotUrl && (
                          <button
                            type="button"
                            onClick={() => handleViewProofScreenshot(proof)}
                            disabled={loadingProofScreenshotId === proof.id}
                            className="inline-flex items-center gap-1.5 px-3 py-2 bg-[#1C1C1C] border border-white/15 text-xs text-neutral-200 rounded-lg hover:border-[#D4AF37] cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>
                              {loadingProofScreenshotId === proof.id ? 'Opening...' : 'View Receipt'}
                            </span>
                          </button>
                        )}
                        <select
                          value={proof.status}
                          onChange={(e) =>
                            handleVerifyPaymentProof(proof, e.target.value as PaymentProofStatus)
                          }
                          aria-label={`Verification status for ${proof.orderRef}`}
                          className="px-3 py-2 bg-[#1C1C1C] border border-white/15 rounded-lg text-xs text-white"
                        >
                          {PAYMENT_PROOF_STATUSES.map((st) => (
                            <option key={st} value={st}>
                              {st}
                            </option>
                          ))}
                        </select>
                        {proof.status !== 'Verified' && (
                          <button
                            type="button"
                            onClick={() => handleVerifyPaymentProof(proof, 'Verified')}
                            className="px-3.5 py-2 bg-[#D4AF37] text-[#101010] text-xs font-semibold rounded-lg hover:bg-[#E5C76B] cursor-pointer whitespace-nowrap shrink-0"
                          >
                            Verify & Mark Paid
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 1C: MAIL WEBSITE ACCESS */}
        {activeTab === 'mail' && (
          <MailAccessPanel
            settings={settings}
            services={services}
            orders={orders}
            enquiries={enquiries}
            senderEmail={user.email}
            onNotify={showToast}
          />
        )}

        {/* TAB 1D: VISITORS ANALYTICS */}
        {activeTab === 'visitors' && (
          <VisitorAnalyticsPanel
            stats={visitorStats}
            events={visitorEvents}
            loading={loadingAdminData}
          />
        )}

        {/* TAB 2: SERVICES & PRICING */}
        {activeTab === 'services' && (
          <div className="space-y-6">
            <div className="flex items-center justify-between gap-4">
              <p className="text-sm text-neutral-300">
                Edit service prices, descriptions, or add new offerings.
              </p>
              <button
                type="button"
                onClick={startNewService}
                className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#D4AF37] text-[#101010] text-xs font-semibold rounded-lg hover:bg-[#E5C76B] cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Add Service</span>
              </button>
            </div>

            {editingService && (
              <form
                onSubmit={handleSaveService}
                className="bg-[#1C1C1C] border border-[#D4AF37]/40 rounded-xl p-6 space-y-4"
              >
                <h3 className="font-display text-2xl font-semibold text-white">
                  {isNewService ? 'Add New Service' : `Edit: ${editingService.title}`}
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs text-neutral-300 mb-1">Service Title *</label>
                    <input
                      type="text"
                      required
                      value={editingService.title}
                      onChange={(e) =>
                        setEditingService({ ...editingService, title: e.target.value })
                      }
                      className="w-full px-3 py-2 bg-[#101010] border border-white/15 rounded-lg text-sm text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-neutral-300 mb-1">Category *</label>
                    <input
                      type="text"
                      required
                      value={editingService.category}
                      onChange={(e) =>
                        setEditingService({ ...editingService, category: e.target.value })
                      }
                      className="w-full px-3 py-2 bg-[#101010] border border-white/15 rounded-lg text-sm text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-neutral-300 mb-1">
                      Starting Price (INR ₹) *
                    </label>
                    <input
                      type="number"
                      min={0}
                      required
                      value={editingService.priceInr}
                      onChange={(e) =>
                        setEditingService({
                          ...editingService,
                          priceInr: Number(e.target.value) || 0,
                        })
                      }
                      className="w-full px-3 py-2 bg-[#101010] border border-white/15 rounded-lg text-sm text-white tabular-nums"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs text-neutral-300 mb-1">Delivery Time *</label>
                    <input
                      type="text"
                      required
                      value={editingService.deliveryTime}
                      onChange={(e) =>
                        setEditingService({ ...editingService, deliveryTime: e.target.value })
                      }
                      className="w-full px-3 py-2 bg-[#101010] border border-white/15 rounded-lg text-sm text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-neutral-300 mb-1">Image URL</label>
                    <input
                      type="text"
                      value={editingService.imageUrl}
                      onChange={(e) =>
                        setEditingService({ ...editingService, imageUrl: e.target.value })
                      }
                      className="w-full px-3 py-2 bg-[#101010] border border-white/15 rounded-lg text-sm text-white"
                    />
                  </div>
                  <div className="flex items-end gap-4 pb-2">
                    <label className="inline-flex items-center gap-2 text-xs text-neutral-200 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={editingService.active}
                        onChange={(e) =>
                          setEditingService({ ...editingService, active: e.target.checked })
                        }
                        className="accent-[#D4AF37]"
                      />
                      <span>Visible on Website</span>
                    </label>
                  </div>
                </div>

                <div>
                  <label className="block text-xs text-neutral-300 mb-1">
                    Short Description *
                  </label>
                  <input
                    type="text"
                    required
                    value={editingService.shortDescription}
                    onChange={(e) =>
                      setEditingService({ ...editingService, shortDescription: e.target.value })
                    }
                    className="w-full px-3 py-2 bg-[#101010] border border-white/15 rounded-lg text-sm text-white"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs text-neutral-300 mb-1">
                      Full Description *
                    </label>
                    <textarea
                      rows={4}
                      required
                      value={editingService.fullDescription}
                      onChange={(e) =>
                        setEditingService({ ...editingService, fullDescription: e.target.value })
                      }
                      className="w-full px-3 py-2 bg-[#101010] border border-white/15 rounded-lg text-sm text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-neutral-300 mb-1">
                      Deliverables (one per line)
                    </label>
                    <textarea
                      rows={4}
                      value={svcFeaturesText}
                      onChange={(e) => setSvcFeaturesText(e.target.value)}
                      className="w-full px-3 py-2 bg-[#101010] border border-white/15 rounded-lg text-sm text-white"
                    />
                  </div>
                </div>

                <div className="flex justify-end gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setEditingService(null)}
                    className="px-4 py-2 text-xs text-neutral-300 hover:text-white cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={savingService}
                    className="px-6 py-2.5 bg-[#D4AF37] text-[#101010] font-semibold text-xs rounded-lg hover:bg-[#E5C76B] cursor-pointer"
                  >
                    {savingService ? 'Saving...' : 'Save Service'}
                  </button>
                </div>
              </form>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {services.map((svc) => (
                <div
                  key={svc.id}
                  className="bg-[#1C1C1C] border border-white/10 rounded-xl p-5 flex items-start justify-between gap-4"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 text-xs text-neutral-400 mb-1">
                      <span>{svc.category}</span>
                      <span aria-hidden="true">·</span>
                      <span>{svc.active ? 'Active' : 'Hidden'}</span>
                    </div>
                    <h4 className="text-base font-semibold text-white">{svc.title}</h4>
                    <p className="text-xs text-neutral-400 mt-1 line-clamp-2">
                      {svc.shortDescription}
                    </p>
                    <p className="font-display text-xl font-semibold text-[#D4AF37] mt-2 tabular-nums">
                      ₹{svc.priceInr.toLocaleString('en-IN')}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => startEditService(svc)}
                      className="p-2 rounded-lg bg-[#101010] border border-white/15 text-neutral-200 hover:border-[#D4AF37] cursor-pointer"
                      aria-label={`Edit ${svc.title}`}
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteService(svc)}
                      className="p-2 rounded-lg bg-[#101010] border border-white/15 text-neutral-400 hover:text-red-400 cursor-pointer"
                      aria-label={`Delete ${svc.title}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 3: PORTFOLIO */}
        {activeTab === 'portfolio' && (
          <div className="space-y-6">
            <div className="flex items-center justify-between gap-4">
              <p className="text-sm text-neutral-300">
                Upload new portfolio projects or curate existing samples.
              </p>
              <button
                type="button"
                onClick={startNewProject}
                className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#D4AF37] text-[#101010] text-xs font-semibold rounded-lg hover:bg-[#E5C76B] cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Upload Project</span>
              </button>
            </div>

            {editingProject && (
              <form
                onSubmit={handleSaveProject}
                className="bg-[#1C1C1C] border border-[#D4AF37]/40 rounded-xl p-6 space-y-4"
              >
                <h3 className="font-display text-2xl font-semibold text-white">
                  {isNewProject ? 'New Portfolio Project' : `Edit: ${editingProject.title}`}
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs text-neutral-300 mb-1">Project Title *</label>
                    <input
                      type="text"
                      required
                      value={editingProject.title}
                      onChange={(e) =>
                        setEditingProject({ ...editingProject, title: e.target.value })
                      }
                      className="w-full px-3 py-2 bg-[#101010] border border-white/15 rounded-lg text-sm text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-neutral-300 mb-1">Category *</label>
                    <select
                      value={editingProject.category}
                      onChange={(e) =>
                        setEditingProject({
                          ...editingProject,
                          category: e.target.value as PortfolioCategory,
                        })
                      }
                      className="w-full px-3 py-2 bg-[#101010] border border-white/15 rounded-lg text-sm text-white"
                    >
                      {PORTFOLIO_CATEGORIES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs text-neutral-300 mb-1">Client Name *</label>
                    <input
                      type="text"
                      required
                      value={editingProject.clientName}
                      onChange={(e) =>
                        setEditingProject({ ...editingProject, clientName: e.target.value })
                      }
                      className="w-full px-3 py-2 bg-[#101010] border border-white/15 rounded-lg text-sm text-white"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs text-neutral-300 mb-1">
                      Outcome / Metric Highlight
                    </label>
                    <input
                      type="text"
                      value={editingProject.outcomeMetric}
                      onChange={(e) =>
                        setEditingProject({ ...editingProject, outcomeMetric: e.target.value })
                      }
                      placeholder="e.g. +140% Engagement · 48h Delivery"
                      className="w-full px-3 py-2 bg-[#101010] border border-white/15 rounded-lg text-sm text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-neutral-300 mb-1">
                      Upload Image File (PNG, JPG, WEBP)
                    </label>
                    <label className="flex items-center gap-2 px-3 py-2 bg-[#101010] border border-white/15 rounded-lg text-xs text-neutral-200 cursor-pointer hover:border-[#D4AF37]">
                      <Upload className="w-4 h-4 text-[#D4AF37]" />
                      <span className="truncate">
                        {projectImageFile ? projectImageFile.name : 'Choose Image File'}
                      </span>
                      <input
                        type="file"
                        accept=".png,.jpg,.jpeg,.webp"
                        onChange={(e) => setProjectImageFile(e.target.files?.[0] || null)}
                        className="sr-only"
                      />
                    </label>
                  </div>
                </div>

                <div>
                  <label className="block text-xs text-neutral-300 mb-1">
                    Or Image URL (if not uploading a file)
                  </label>
                  <input
                    type="text"
                    value={editingProject.imageUrl}
                    onChange={(e) =>
                      setEditingProject({ ...editingProject, imageUrl: e.target.value })
                    }
                    className="w-full px-3 py-2 bg-[#101010] border border-white/15 rounded-lg text-sm text-white"
                  />
                </div>

                <div>
                  <label className="block text-xs text-neutral-300 mb-1">Project Summary *</label>
                  <textarea
                    rows={3}
                    required
                    value={editingProject.summary}
                    onChange={(e) =>
                      setEditingProject({ ...editingProject, summary: e.target.value })
                    }
                    className="w-full px-3 py-2 bg-[#101010] border border-white/15 rounded-lg text-sm text-white"
                  />
                </div>

                <div className="flex justify-end gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setEditingProject(null)}
                    className="px-4 py-2 text-xs text-neutral-300 hover:text-white cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={savingProject}
                    className="px-6 py-2.5 bg-[#D4AF37] text-[#101010] font-semibold text-xs rounded-lg hover:bg-[#E5C76B] cursor-pointer"
                  >
                    {savingProject ? 'Uploading...' : 'Save Project'}
                  </button>
                </div>
              </form>
            )}

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {portfolio.map((proj) => (
                <div
                  key={proj.id}
                  className="bg-[#1C1C1C] border border-white/10 rounded-xl overflow-hidden flex flex-col justify-between"
                >
                  <div className="aspect-[4/3] bg-[#101010] overflow-hidden">
                    <StudioImage
                      src={proj.imageUrl}
                      alt={proj.title}
                      titleFallback={proj.title}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="p-4 flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-xs text-[#D4AF37]">{proj.category}</p>
                      <h4 className="text-sm font-semibold text-white truncate">{proj.title}</h4>
                      <p className="text-xs text-neutral-400">{proj.clientName}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeleteProject(proj)}
                      className="p-2 text-neutral-400 hover:text-red-400 cursor-pointer shrink-0"
                      aria-label={`Delete ${proj.title}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 4: ENQUIRIES */}
        {activeTab === 'enquiries' && (
          <div className="space-y-4">
            {enquiries.length === 0 ? (
              <div className="bg-[#1C1C1C] border border-white/10 rounded-xl p-10 text-center text-sm text-neutral-400">
                No contact enquiries received yet.
              </div>
            ) : (
              enquiries.map((enq) => (
                <div
                  key={enq.id}
                  className="bg-[#1C1C1C] border border-white/10 rounded-xl p-6 flex flex-col md:flex-row md:items-start justify-between gap-4"
                >
                  <div className="space-y-2 max-w-2xl">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-neutral-400">
                      <span className="text-[#D4AF37] font-medium">{enq.status}</span>
                      <span aria-hidden="true">·</span>
                      <span>{enq.name}</span>
                      <span aria-hidden="true">·</span>
                      <span>{enq.email}</span>
                      {enq.phone && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono-data">{enq.phone}</span>
                        </>
                      )}
                      <span aria-hidden="true">·</span>
                      <span>{formatDate(enq.createdAt)}</span>
                    </div>
                    <h4 className="text-base font-semibold text-white">{enq.subject}</h4>
                    <p className="text-sm text-neutral-300 leading-relaxed whitespace-pre-wrap">
                      {enq.message}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <select
                      value={enq.status}
                      onChange={(e) =>
                        handleEnquiryStatus(enq, e.target.value as EnquiryStatus)
                      }
                      aria-label={`Status for enquiry from ${enq.name}`}
                      className="px-3 py-2 bg-[#101010] border border-white/15 rounded-lg text-xs text-white"
                    >
                      {ENQUIRY_STATUSES.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={() => handleDeleteEnquiry(enq)}
                      aria-label="Delete enquiry"
                      className="p-2 text-neutral-400 hover:text-red-400 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* TAB 5: BUSINESS INFORMATION */}
        {activeTab === 'business' && (
          <form
            onSubmit={handleSaveBusinessSettings}
            className="bg-[#1C1C1C] border border-white/10 rounded-xl p-6 sm:p-8 max-w-3xl space-y-5"
          >
            <div>
              <h3 className="font-display text-2xl font-semibold text-white">
                Studio Business Information
              </h3>
              <p className="text-xs text-neutral-400 mt-1">
                Updates apply immediately across Contact Us, Hero, Footer, and WhatsApp links.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs text-neutral-300 mb-1">Business Name *</label>
                <input
                  type="text"
                  required
                  value={bizForm.businessName}
                  onChange={(e) => setBizForm({ ...bizForm, businessName: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-[#101010] border border-white/15 rounded-lg text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-xs text-neutral-300 mb-1">Founder Name *</label>
                <input
                  type="text"
                  required
                  value={bizForm.founderName}
                  onChange={(e) => setBizForm({ ...bizForm, founderName: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-[#101010] border border-white/15 rounded-lg text-sm text-white"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs text-neutral-300 mb-1">Phone *</label>
                <input
                  type="text"
                  required
                  value={bizForm.phone}
                  onChange={(e) => setBizForm({ ...bizForm, phone: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-[#101010] border border-white/15 rounded-lg text-sm text-white font-mono-data"
                />
              </div>
              <div>
                <label className="block text-xs text-neutral-300 mb-1">WhatsApp Number *</label>
                <input
                  type="text"
                  required
                  value={bizForm.whatsapp}
                  onChange={(e) => setBizForm({ ...bizForm, whatsapp: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-[#101010] border border-white/15 rounded-lg text-sm text-white font-mono-data"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs text-neutral-300 mb-1">
                  Business Email (Editable)
                </label>
                <input
                  type="email"
                  value={bizForm.email}
                  onChange={(e) => setBizForm({ ...bizForm, email: e.target.value })}
                  placeholder="contact@gowthamdigitalstudios.in"
                  className="w-full px-3.5 py-2.5 bg-[#101010] border border-white/15 rounded-lg text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-xs text-neutral-300 mb-1">Location *</label>
                <input
                  type="text"
                  required
                  value={bizForm.location}
                  onChange={(e) => setBizForm({ ...bizForm, location: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-[#101010] border border-white/15 rounded-lg text-sm text-white"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs text-neutral-300 mb-1">Tagline</label>
              <input
                type="text"
                value={bizForm.tagline}
                onChange={(e) => setBizForm({ ...bizForm, tagline: e.target.value })}
                className="w-full px-3.5 py-2.5 bg-[#101010] border border-white/15 rounded-lg text-sm text-white"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs text-neutral-300 mb-1">Instagram URL</label>
                <input
                  type="url"
                  value={bizForm.instagramUrl}
                  onChange={(e) => setBizForm({ ...bizForm, instagramUrl: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-[#101010] border border-white/15 rounded-lg text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-xs text-neutral-300 mb-1">LinkedIn URL</label>
                <input
                  type="url"
                  value={bizForm.linkedinUrl}
                  onChange={(e) => setBizForm({ ...bizForm, linkedinUrl: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-[#101010] border border-white/15 rounded-lg text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-xs text-neutral-300 mb-1">Behance URL</label>
                <input
                  type="url"
                  value={bizForm.behanceUrl}
                  onChange={(e) => setBizForm({ ...bizForm, behanceUrl: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-[#101010] border border-white/15 rounded-lg text-sm text-white"
                />
              </div>
            </div>

            <div className="pt-3 flex justify-end">
              <button
                type="submit"
                disabled={savingBiz}
                className="px-6 py-3 bg-[#D4AF37] text-[#101010] font-semibold text-sm rounded-lg hover:bg-[#E5C76B] cursor-pointer"
              >
                {savingBiz ? 'Saving...' : 'Save Business Info'}
              </button>
            </div>
          </form>
        )}
      </div>
    </section>
  );
}
