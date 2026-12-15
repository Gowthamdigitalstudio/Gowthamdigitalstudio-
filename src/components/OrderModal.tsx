import {
  ArrowLeft,
  Building2,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  FileUp,
  Loader2,
  MessageCircle,
  Paperclip,
  QrCode,
  ShieldCheck,
  Smartphone,
  X,
} from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import {
  buildUpiDeepLink,
  createOrder,
  createPaymentProof,
  formatWhatsAppUrl,
  generateId,
  generateOrderRef,
} from '../lib/studioApi';
import { uploadStudioFile, validateAttachmentFile } from '../lib/uploads';
import {
  VALIDATION_LIMITS,
  type BusinessSettings,
  type PaymentConfig,
  type PaymentMethod,
  type PaymentStatus,
  type ServiceItem,
} from '../types/studio';
import { CompanySlip, type CompanySlipData } from './CompanySlip';
import { UpiQrCode } from './UpiQrCode';

interface OrderModalProps {
  isOpen: boolean;
  onClose: () => void;
  services: ServiceItem[];
  initialService: ServiceItem | null;
  settings: BusinessSettings;
  paymentConfig: PaymentConfig;
}

type CheckoutStep = 'details' | 'payment' | 'completed';

function fileToBase64(file: File): Promise<{ base64: string; mimeType: string }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || '');
      const parts = result.split(',');
      if (parts.length < 2) {
        reject(new Error('Could not read payment screenshot.'));
        return;
      }
      resolve({
        base64: parts[1],
        mimeType: file.type || 'image/png',
      });
    };
    reader.onerror = () => reject(new Error('Failed to read payment screenshot.'));
    reader.readAsDataURL(file);
  });
}

function formatTimer(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function OrderModal({
  isOpen,
  onClose,
  services,
  initialService,
  settings,
  paymentConfig,
}: OrderModalProps) {
  const activeServices = services.filter((s) => s.active);

  const [step, setStep] = useState<CheckoutStep>('details');
  const [customerName, setCustomerName] = useState('');
  const [mobile, setMobile] = useState('');
  const [email, setEmail] = useState('');
  const [selectedServiceId, setSelectedServiceId] = useState('');
  const [projectDescription, setProjectDescription] = useState('');
  const [requiredDeadline, setRequiredDeadline] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('UPI / QR');
  const [file, setFile] = useState<File | null>(null);

  const [draftOrderRef, setDraftOrderRef] = useState('');
  const [secondsLeft, setSecondsLeft] = useState(600);
  const [qrViewMode, setQrViewMode] = useState<'official' | 'dynamic'>('official');

  // Automated payment verification state
  const [utrInput, setUtrInput] = useState('');
  const [proofMethod, setProofMethod] = useState<
    'UPI / QR' | 'Bank Transfer' | 'PhonePe / GPay / Paytm'
  >('UPI / QR');
  const [proofFile, setProofFile] = useState<File | null>(null);
  const [verifyingAndSaving, setVerifyingAndSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copiedField, setCopiedField] = useState<string | null>(null);

  const [completedSlip, setCompletedSlip] = useState<CompanySlipData | null>(null);

  useEffect(() => {
    if (isOpen) {
      if (initialService) {
        setSelectedServiceId(initialService.id);
      } else if (activeServices.length > 0 && !selectedServiceId) {
        setSelectedServiceId(activeServices[0].id);
      }
      setErrorMsg(null);
    }
  }, [isOpen, initialService, activeServices, selectedServiceId]);

  useEffect(() => {
    if (!isOpen || step !== 'payment') return;
    const interval = setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(interval);
  }, [isOpen, step]);

  if (!isOpen) return null;

  const selectedService =
    activeServices.find((s) => s.id === selectedServiceId) || activeServices[0];

  const resetForm = () => {
    setStep('details');
    setCustomerName('');
    setMobile('');
    setEmail('');
    setProjectDescription('');
    setRequiredDeadline('');
    setPaymentMethod('UPI / QR');
    setFile(null);
    setDraftOrderRef('');
    setSecondsLeft(600);
    setUtrInput('');
    setProofFile(null);
    setErrorMsg(null);
    setCompletedSlip(null);
  };

  const handleClose = () => {
    setErrorMsg(null);
    onClose();
  };

  const handleCopy = async (label: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedField(label);
      setTimeout(() => setCopiedField((prev) => (prev === label ? null : prev)), 2000);
    } catch {
      // Clipboard API unavailable
    }
  };

  const validateOrderDetails = (): string | null => {
    const cleanName = customerName.trim();
    if (
      cleanName.length < VALIDATION_LIMITS.NAME_MIN ||
      cleanName.length > VALIDATION_LIMITS.NAME_MAX
    ) {
      return `Please enter your full name (${VALIDATION_LIMITS.NAME_MIN}–${VALIDATION_LIMITS.NAME_MAX} characters).`;
    }
    if (!VALIDATION_LIMITS.MOBILE_REGEX.test(mobile.trim())) {
      return 'Please enter a valid mobile number (8–20 digits, e.g. +91 7022994180).';
    }
    if (!VALIDATION_LIMITS.EMAIL_REGEX.test(email.trim())) {
      return 'Please enter a valid email address.';
    }
    if (!selectedService) {
      return 'Please select a service.';
    }
    const cleanDesc = projectDescription.trim();
    if (
      cleanDesc.length < VALIDATION_LIMITS.DESCRIPTION_MIN ||
      cleanDesc.length > VALIDATION_LIMITS.DESCRIPTION_MAX
    ) {
      return `Please describe your project requirements (${VALIDATION_LIMITS.DESCRIPTION_MIN}–${VALIDATION_LIMITS.DESCRIPTION_MAX} characters).`;
    }
    if (requiredDeadline.trim().length < 4) {
      return 'Please specify your required deadline.';
    }
    if (file) {
      const fileError = validateAttachmentFile(file, false);
      if (fileError) return fileError;
    }
    return null;
  };

  const handleProceedToPayment = (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    const validationError = validateOrderDetails();
    if (validationError) {
      setErrorMsg(validationError);
      return;
    }
    const nextRef = draftOrderRef || generateOrderRef();
    setDraftOrderRef(nextRef);
    setSecondsLeft(600);
    setProofMethod(paymentMethod === 'Bank Transfer' ? 'Bank Transfer' : 'UPI / QR');
    setStep('payment');
  };

  const handleVerifyAndCompleteOrder = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedService) return;
    setErrorMsg(null);

    const cleanUtr = utrInput.trim();
    if (cleanUtr.length < 6 || cleanUtr.length > 120) {
      setErrorMsg('Enter your valid 12-digit UTR / Bank Transaction Reference ID (minimum 6 characters).');
      return;
    }

    if (proofFile) {
      const fileError = validateAttachmentFile(proofFile, true);
      if (fileError) {
        setErrorMsg(fileError);
        return;
      }
    }

    setVerifyingAndSaving(true);
    try {
      let screenshotPayload: { base64: string; mimeType: string } | null = null;
      if (proofFile) {
        screenshotPayload = await fileToBase64(proofFile);
      }

      // 1. Run Automated Payment Verification on server (UTR validation + optional Gemini receipt inspection)
      const verifyResp = await fetch('/api/payments/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orderRef: draftOrderRef,
          amountInr: selectedService.priceInr,
          paymentMethod,
          transactionId: cleanUtr,
          expectedUpiId: paymentConfig.upiId,
          ...(screenshotPayload
            ? {
                screenshotBase64: screenshotPayload.base64,
                screenshotMimeType: screenshotPayload.mimeType,
              }
            : {}),
        }),
      });

      const verifyData = (await verifyResp.json().catch(() => ({}))) as {
        verified?: boolean;
        paymentStatus?: 'Paid' | 'Verification Pending';
        receiptNumber?: string;
        extractedUtr?: string;
        summary?: string;
        error?: string;
      };

      if (!verifyResp.ok || !verifyData.verified) {
        setErrorMsg(
          verifyData.error ||
            'Payment verification failed. Please double-check your UTR or payment screenshot.',
        );
        setVerifyingAndSaving(false);
        return;
      }

      const finalUtr = verifyData.extractedUtr?.trim() || cleanUtr;
      const resolvedPaymentStatus: PaymentStatus =
        verifyData.paymentStatus === 'Paid' ? 'Paid' : 'Verification Pending';

      // 2. Upload project brief attachment & payment screenshot if provided
      let attachmentUrl = '';
      let attachmentName = '';
      let attachmentSize = 0;

      if (file) {
        const uploaded = await uploadStudioFile(
          file,
          'order_attachments',
          generateId('att'),
        );
        attachmentUrl = uploaded.url;
        attachmentName = uploaded.name;
        attachmentSize = uploaded.size;
      }

      let screenshotUrl = '';
      if (proofFile) {
        const uploadedProof = await uploadStudioFile(
          proofFile,
          'order_attachments',
          generateId('payimg'),
        );
        screenshotUrl = uploadedProof.url;
      }

      // 3. Persist verified order & payment proof to Firestore
      const savedOrder = await createOrder({
        customerName,
        mobile,
        email,
        serviceId: selectedService.id,
        serviceTitle: selectedService.title,
        servicePriceInr: selectedService.priceInr,
        projectDescription,
        requiredDeadline,
        attachmentUrl,
        attachmentName,
        attachmentSize,
        paymentMethod,
        paymentStatus: resolvedPaymentStatus === 'Paid' ? 'Paid' : 'Verification Pending',
        paymentReference: finalUtr,
        preGeneratedOrderRef: draftOrderRef,
      });

      await createPaymentProof({
        orderId: savedOrder.id,
        orderRef: savedOrder.orderRef,
        payerName: customerName.trim(),
        paymentMethod: proofMethod,
        transactionId: finalUtr,
        amountInr: Math.max(1, selectedService.priceInr),
        screenshotUrl,
        status: resolvedPaymentStatus === 'Paid' ? 'Verified' : 'Pending Verification',
      });

      // 4. Issue official Company Slip upon completed order
      const issuedAt = new Date().toLocaleString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });

      setCompletedSlip({
        orderRef: savedOrder.orderRef,
        slipNumber: verifyData.receiptNumber || `SLIP-${savedOrder.orderRef}`,
        customerName: customerName.trim(),
        mobile: mobile.trim(),
        email: email.trim().toLowerCase(),
        serviceTitle: selectedService.title,
        amountInr: selectedService.priceInr,
        deadline: requiredDeadline.trim(),
        paymentMethod,
        paymentStatus: resolvedPaymentStatus,
        paymentReference: finalUtr,
        issuedAt,
        verificationSummary: verifyData.summary,
      });
      setStep('completed');
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Unable to complete your order right now. Please try again.';
      setErrorMsg(
        msg.startsWith('{')
          ? 'Unable to save verified order due to validation or network constraints. Please verify your details and try again.'
          : msg,
      );
    } finally {
      setVerifyingAndSaving(false);
    }
  };

  const todayStr = new Date().toISOString().split('T')[0];

  // Prepaid online payment methods only — Cash on Delivery (COD) removed
  const availableMethods: { value: PaymentMethod; label: string; sub: string }[] = [];
  if (paymentConfig.acceptUpi) {
    availableMethods.push({
      value: 'UPI / QR',
      label: 'UPI / Navi QR (Instant)',
      sub: 'Navi, GPay, PhonePe, Paytm, BHIM',
    });
  }
  if (paymentConfig.acceptBankTransfer || availableMethods.length === 0) {
    availableMethods.push({
      value: 'Bank Transfer',
      label: 'Bank Transfer (IMPS / NEFT)',
      sub: 'Direct online bank transfer',
    });
  }

  const activeUpiId = paymentConfig.upiId || '7022994180-2@nyes';
  const activePayeeName = paymentConfig.upiName || 'Mr Gowtham Kumar';
  const upiDeepLink = selectedService
    ? buildUpiDeepLink(
        activeUpiId,
        activePayeeName,
        selectedService.priceInr,
        draftOrderRef || 'GDS-ORDER',
      )
    : '';

  const hasBankDetails = Boolean(
    paymentConfig.bankAccountNumber.trim() && paymentConfig.bankIfsc.trim(),
  );

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="order-modal-title"
      onClick={handleClose}
    >
      <div
        className="bg-[#1C1C1C] border border-white/15 rounded-xl max-w-2xl w-full max-h-[92vh] overflow-y-auto shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-5 border-b border-white/10 flex items-center justify-between gap-4 sticky top-0 bg-[#1C1C1C] z-10 print:hidden">
          <div>
            <p className="text-xs font-medium tracking-widest text-[#D4AF37] uppercase">
              {settings.businessName}
            </p>
            <h2
              id="order-modal-title"
              className="font-display text-2xl sm:text-3xl font-semibold text-white"
            >
              {step === 'details'
                ? 'Place Service Order'
                : step === 'payment'
                  ? 'Automated UPI & Online Payment'
                  : 'Order Completed · Company Slip'}
            </h2>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close order modal"
            className="w-10 h-10 rounded-lg border border-white/15 text-neutral-300 hover:text-white hover:border-[#D4AF37] flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 sm:p-8">
          {/* Step Progress Strip */}
          <div className="flex items-center justify-between gap-2 pb-6 mb-6 border-b border-white/10 text-xs print:hidden">
            <span className={step === 'details' ? 'text-[#D4AF37] font-semibold' : 'text-neutral-400'}>
              1. Order Brief
            </span>
            <span className="h-px flex-1 bg-white/10" aria-hidden="true" />
            <span className={step === 'payment' ? 'text-[#D4AF37] font-semibold' : 'text-neutral-400'}>
              2. Prepaid Payment
            </span>
            <span className="h-px flex-1 bg-white/10" aria-hidden="true" />
            <span className={step === 'completed' ? 'text-emerald-400 font-semibold' : 'text-neutral-400'}>
              3. Company Slip
            </span>
          </div>

          {step === 'completed' && completedSlip ? (
            <div className="space-y-6">
              <div className="flex items-start gap-3 p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/40 print:hidden">
                <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-semibold text-white">
                    Order Completed &amp; Verified ({completedSlip.orderRef})
                  </p>
                  <p className="text-xs text-neutral-300 mt-0.5">
                    Your Company Slip is ready below. Download or print it for your records.
                  </p>
                </div>
              </div>

              <CompanySlip slip={completedSlip} settings={settings} upiId={activeUpiId} />

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2 print:hidden">
                <a
                  href={formatWhatsAppUrl(
                    settings.whatsapp,
                    `Hello ${settings.founderName}, my order is completed with ${settings.businessName}.\nSlip No: ${completedSlip.slipNumber}\nOrder Ref: ${completedSlip.orderRef}\nService: ${completedSlip.serviceTitle}\nAmount Paid: ₹${completedSlip.amountInr}\nUTR / Ref: ${completedSlip.paymentReference}\nDeadline: ${completedSlip.deadline}`,
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#101010] border border-[#D4AF37]/50 text-[#D4AF37] font-semibold text-xs sm:text-sm rounded-lg hover:bg-[#D4AF37] hover:text-[#101010] transition-colors"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>Send Slip to WhatsApp</span>
                </a>
                <button
                  type="button"
                  onClick={() => {
                    resetForm();
                    handleClose();
                  }}
                  className="px-5 py-2.5 text-sm font-medium text-neutral-300 border border-white/15 rounded-lg hover:text-white cursor-pointer"
                >
                  Done
                </button>
              </div>
            </div>
          ) : step === 'payment' && selectedService ? (
            <form onSubmit={handleVerifyAndCompleteOrder} className="space-y-6" noValidate>
              {errorMsg && (
                <div
                  role="alert"
                  className="p-4 rounded-lg bg-red-500/10 border border-red-500/40 text-sm text-red-200"
                >
                  {errorMsg}
                </div>
              )}

              {/* Live Payment Session Header */}
              <div className="bg-[#101010] border border-[#D4AF37]/40 rounded-xl p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <p className="text-[11px] text-neutral-400">
                    {selectedService.title} · <span className="font-mono-data text-[#D4AF37]">{draftOrderRef}</span>
                  </p>
                  <p className="font-display text-2xl sm:text-3xl font-semibold text-white tabular-nums mt-0.5">
                    Pay ₹{selectedService.priceInr.toLocaleString('en-IN')}.00
                  </p>
                </div>
                <div className="flex items-center gap-2 px-3 py-2 bg-[#1C1C1C] border border-white/10 rounded-lg text-xs">
                  <Clock className="w-4 h-4 text-[#D4AF37]" />
                  <span className="font-mono-data text-white">{formatTimer(secondsLeft)}</span>
                </div>
              </div>

              {/* Navi QR / Dynamic UPI Panel */}
              <div className="bg-[#141414] border border-white/10 rounded-xl p-5 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3">
                  <div className="flex items-center gap-2">
                    <QrCode className="w-4 h-4 text-[#D4AF37]" />
                    <h3 className="text-sm font-semibold text-white">
                      {paymentMethod === 'Bank Transfer'
                        ? 'Bank Transfer & Instant Verification'
                        : 'Scan Navi / UPI QR Code'}
                    </h3>
                  </div>
                  {paymentConfig.qrImageUrl && upiDeepLink && (
                    <div className="inline-flex rounded-lg bg-[#101010] border border-white/10 p-0.5 text-[11px]">
                      <button
                        type="button"
                        onClick={() => setQrViewMode('official')}
                        className={`px-2.5 py-1 rounded-md cursor-pointer ${
                          qrViewMode === 'official'
                            ? 'bg-[#D4AF37] text-[#101010] font-semibold'
                            : 'text-neutral-300'
                        }`}
                      >
                        Navi QR
                      </button>
                      <button
                        type="button"
                        onClick={() => setQrViewMode('dynamic')}
                        className={`px-2.5 py-1 rounded-md cursor-pointer ${
                          qrViewMode === 'dynamic'
                            ? 'bg-[#D4AF37] text-[#101010] font-semibold'
                            : 'text-neutral-300'
                        }`}
                      >
                        ₹{selectedService.priceInr} Locked QR
                      </button>
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-12 gap-5 items-center">
                  <div className="sm:col-span-5 flex flex-col items-center justify-center">
                    <UpiQrCode
                      upiLink={upiDeepLink}
                      customQrUrl={
                        qrViewMode === 'official' && paymentConfig.qrImageUrl
                          ? paymentConfig.qrImageUrl
                          : undefined
                      }
                      label={`Pay ₹${selectedService.priceInr} to ${activePayeeName}`}
                    />
                    <p className="text-[11px] text-neutral-400 mt-2 text-center">
                      Pay with Navi, GPay, PhonePe, or Paytm
                    </p>
                  </div>

                  <div className="sm:col-span-7 space-y-3">
                    <div className="p-3 bg-[#101010] border border-white/10 rounded-lg flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-[11px] text-neutral-400">
                          UPI ID ({activePayeeName})
                        </p>
                        <p className="font-mono-data text-xs sm:text-sm text-white truncate">
                          {activeUpiId}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleCopy('upi', activeUpiId)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs bg-[#1C1C1C] border border-white/15 rounded text-neutral-200 hover:border-[#D4AF37] cursor-pointer shrink-0"
                      >
                        {copiedField === 'upi' ? (
                          <Check className="w-3.5 h-3.5 text-emerald-400" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                        <span>{copiedField === 'upi' ? 'Copied' : 'Copy'}</span>
                      </button>
                    </div>

                    <div className="p-3 bg-[#101010] border border-white/10 rounded-lg flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-[11px] text-neutral-400">PhonePe / GPay / Paytm No.</p>
                        <p className="font-mono-data text-xs sm:text-sm text-white">
                          {paymentConfig.upiPhone || settings.whatsapp}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          handleCopy('phone', paymentConfig.upiPhone || settings.whatsapp)
                        }
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs bg-[#1C1C1C] border border-white/15 rounded text-neutral-200 hover:border-[#D4AF37] cursor-pointer shrink-0"
                      >
                        {copiedField === 'phone' ? (
                          <Check className="w-3.5 h-3.5 text-emerald-400" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                        <span>{copiedField === 'phone' ? 'Copied' : 'Copy'}</span>
                      </button>
                    </div>

                    {upiDeepLink && (
                      <a
                        href={upiDeepLink}
                        className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-[#D4AF37] text-[#101010] font-semibold text-xs sm:text-sm rounded-lg hover:bg-[#E5C76B] transition-colors"
                      >
                        <Smartphone className="w-4 h-4" />
                        <span>
                          Open UPI App (Pay ₹{selectedService.priceInr.toLocaleString('en-IN')})
                        </span>
                      </a>
                    )}
                  </div>
                </div>

                {hasBankDetails && (
                  <div className="pt-4 border-t border-white/10 space-y-2">
                    <div className="flex items-center gap-2 text-xs font-semibold text-white">
                      <Building2 className="w-4 h-4 text-[#D4AF37]" />
                      <span>Bank Transfer (IMPS / NEFT)</span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3.5 bg-[#101010] border border-white/10 rounded-lg text-xs">
                      <div>
                        <span className="text-neutral-400">Account Name: </span>
                        <span className="text-white">{paymentConfig.bankAccountName}</span>
                      </div>
                      <div>
                        <span className="text-neutral-400">Bank: </span>
                        <span className="text-white">{paymentConfig.bankName || '—'}</span>
                      </div>
                      <div>
                        <span className="text-neutral-400">Account No: </span>
                        <span className="font-mono-data text-white">
                          {paymentConfig.bankAccountNumber}
                        </span>
                      </div>
                      <div>
                        <span className="text-neutral-400">IFSC: </span>
                        <span className="font-mono-data text-white">{paymentConfig.bankIfsc}</span>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Automated Payment Verification Form */}
              <div className="bg-[#101010] border border-white/10 rounded-xl p-5 space-y-4">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#D4AF37]">
                  <ShieldCheck className="w-4 h-4" />
                  <span>Step 2: Verify Payment &amp; Issue Company Slip</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] text-neutral-400 mb-1">
                      Payment App Used *
                    </label>
                    <select
                      value={proofMethod}
                      onChange={(e) =>
                        setProofMethod(
                          e.target.value as 'UPI / QR' | 'Bank Transfer' | 'PhonePe / GPay / Paytm',
                        )
                      }
                      aria-label="Payment channel used"
                      className="w-full px-3 py-2.5 bg-[#1C1C1C] border border-white/15 rounded-lg text-xs text-white"
                    >
                      <option value="UPI / QR">Navi / UPI QR</option>
                      <option value="PhonePe / GPay / Paytm">PhonePe / GPay / Paytm</option>
                      <option value="Bank Transfer">Bank Transfer (IMPS/NEFT)</option>
                    </select>
                  </div>
                  <div>
                    <label
                      htmlFor="pay-utr-input"
                      className="block text-[11px] text-neutral-400 mb-1"
                    >
                      12-Digit UTR / Transaction ID *
                    </label>
                    <input
                      id="pay-utr-input"
                      type="text"
                      required
                      value={utrInput}
                      onChange={(e) => setUtrInput(e.target.value)}
                      placeholder="e.g. 434912345678"
                      className="w-full px-3 py-2.5 bg-[#1C1C1C] border border-white/15 rounded-lg text-xs text-white placeholder-neutral-500 font-mono-data focus:outline-none focus:border-[#D4AF37]"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3">
                  <label className="inline-flex items-center gap-2 px-3.5 py-2 bg-[#1C1C1C] border border-white/15 rounded-lg text-xs text-neutral-200 hover:border-[#D4AF37] cursor-pointer">
                    <FileUp className="w-3.5 h-3.5 text-[#D4AF37]" />
                    <span className="truncate max-w-[220px]">
                      {proofFile ? proofFile.name : 'Upload Payment Screenshot (Optional)'}
                    </span>
                    <input
                      type="file"
                      accept=".png,.jpg,.jpeg,.webp"
                      onChange={(e) => setProofFile(e.target.files?.[0] || null)}
                      className="sr-only"
                    />
                  </label>
                  <p className="text-[11px] text-neutral-400">
                    Screenshots are automatically checked for instant confirmation.
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                <button
                  type="button"
                  disabled={verifyingAndSaving}
                  onClick={() => {
                    setErrorMsg(null);
                    setStep('details');
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-medium text-neutral-300 border border-white/15 rounded-lg hover:text-white cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Edit Order Brief</span>
                </button>

                <button
                  type="submit"
                  disabled={verifyingAndSaving}
                  className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-[#D4AF37] text-[#101010] font-semibold text-sm rounded-lg hover:bg-[#E5C76B] disabled:opacity-60 transition-colors cursor-pointer"
                >
                  {verifyingAndSaving && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>
                    {verifyingAndSaving
                      ? 'Verifying & Issuing Slip...'
                      : 'Verify Payment & Complete Order'}
                  </span>
                </button>
              </div>
            </form>
          ) : (
            <form onSubmit={handleProceedToPayment} className="space-y-5" noValidate>
              {errorMsg && (
                <div
                  role="alert"
                  className="p-4 rounded-lg bg-red-500/10 border border-red-500/40 text-sm text-red-200"
                >
                  {errorMsg}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="ord-name"
                    className="block text-xs font-medium text-neutral-300 mb-1.5"
                  >
                    Customer Name *
                  </label>
                  <input
                    id="ord-name"
                    type="text"
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Your full name"
                    className="w-full px-3.5 py-2.5 bg-[#101010] border border-white/15 rounded-lg text-sm text-white placeholder-neutral-500 focus:outline-none focus:border-[#D4AF37]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="ord-mobile"
                    className="block text-xs font-medium text-neutral-300 mb-1.5"
                  >
                    Mobile Number *
                  </label>
                  <input
                    id="ord-mobile"
                    type="tel"
                    required
                    value={mobile}
                    onChange={(e) => setMobile(e.target.value)}
                    placeholder="+91 98765 43210"
                    className="w-full px-3.5 py-2.5 bg-[#101010] border border-white/15 rounded-lg text-sm text-white placeholder-neutral-500 focus:outline-none focus:border-[#D4AF37]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="ord-email"
                    className="block text-xs font-medium text-neutral-300 mb-1.5"
                  >
                    Email Address *
                  </label>
                  <input
                    id="ord-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full px-3.5 py-2.5 bg-[#101010] border border-white/15 rounded-lg text-sm text-white placeholder-neutral-500 focus:outline-none focus:border-[#D4AF37]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="ord-deadline"
                    className="block text-xs font-medium text-neutral-300 mb-1.5"
                  >
                    Required Deadline *
                  </label>
                  <input
                    id="ord-deadline"
                    type="date"
                    min={todayStr}
                    required
                    value={requiredDeadline}
                    onChange={(e) => setRequiredDeadline(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-[#101010] border border-white/15 rounded-lg text-sm text-white focus:outline-none focus:border-[#D4AF37]"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="ord-service"
                  className="block text-xs font-medium text-neutral-300 mb-1.5"
                >
                  Selected Service *
                </label>
                <select
                  id="ord-service"
                  value={selectedServiceId}
                  onChange={(e) => setSelectedServiceId(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-[#101010] border border-white/15 rounded-lg text-sm text-white focus:outline-none focus:border-[#D4AF37]"
                >
                  {activeServices.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.title} — ₹{s.priceInr.toLocaleString('en-IN')}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <div className="flex items-center justify-between mb-2">
                  <p className="block text-xs font-medium text-neutral-300">
                    Online Payment Method *
                  </p>
                  <span className="text-[11px] text-neutral-400">
                    Prepaid only · Instant Company Slip
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {availableMethods.map((method) => {
                    const selected = paymentMethod === method.value;
                    return (
                      <button
                        key={method.value}
                        type="button"
                        onClick={() => setPaymentMethod(method.value)}
                        className={`p-3.5 rounded-lg border text-left transition-colors cursor-pointer ${
                          selected
                            ? 'bg-[#D4AF37]/15 border-[#D4AF37] text-white'
                            : 'bg-[#101010] border-white/15 text-neutral-300 hover:border-white/30'
                        }`}
                      >
                        <p className="text-xs font-semibold">{method.label}</p>
                        <p className="text-[11px] text-neutral-400 mt-0.5">{method.sub}</p>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label
                  htmlFor="ord-desc"
                  className="block text-xs font-medium text-neutral-300 mb-1.5"
                >
                  Project Description *
                </label>
                <textarea
                  id="ord-desc"
                  rows={4}
                  required
                  value={projectDescription}
                  onChange={(e) => setProjectDescription(e.target.value)}
                  placeholder="Share your goals, dimensions, text content, brand colors, or reference notes..."
                  className="w-full px-3.5 py-2.5 bg-[#101010] border border-white/15 rounded-lg text-sm text-white placeholder-neutral-500 focus:outline-none focus:border-[#D4AF37]"
                />
              </div>

              <div>
                <label
                  htmlFor="ord-file"
                  className="block text-xs font-medium text-neutral-300 mb-1.5"
                >
                  File Attachment (Optional — PDF, PNG, JPG, XLSX, PPTX, DOCX, ZIP)
                </label>
                <div className="flex flex-wrap items-center gap-3">
                  <label
                    htmlFor="ord-file"
                    className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#101010] border border-white/15 rounded-lg text-xs font-medium text-neutral-200 hover:border-[#D4AF37] cursor-pointer transition-colors"
                  >
                    <FileUp className="w-4 h-4 text-[#D4AF37]" />
                    <span>{file ? 'Change File' : 'Attach File'}</span>
                    <input
                      id="ord-file"
                      type="file"
                      accept=".pdf,.png,.jpg,.jpeg,.webp,.xlsx,.xls,.csv,.pptx,.ppt,.docx,.doc,.txt,.zip"
                      onChange={(e) => {
                        const chosen = e.target.files?.[0] || null;
                        setFile(chosen);
                      }}
                      className="sr-only"
                    />
                  </label>
                  {file && (
                    <div className="flex items-center gap-2 text-xs text-neutral-300">
                      <Paperclip className="w-3.5 h-3.5 text-[#D4AF37]" />
                      <span className="truncate max-w-[200px]">{file.name}</span>
                      <span className="text-neutral-500 tabular-nums">
                        ({Math.round(file.size / 1024)} KB)
                      </span>
                      <button
                        type="button"
                        onClick={() => setFile(null)}
                        className="text-neutral-400 hover:text-white cursor-pointer"
                        aria-label="Remove attachment"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              </div>

              <div className="pt-4 border-t border-white/10 flex flex-wrap items-center justify-between gap-4">
                <a
                  href={formatWhatsAppUrl(
                    settings.whatsapp,
                    `Hello ${settings.founderName}, I have a quick question about ${
                      selectedService?.title || 'your services'
                    } at ${settings.businessName}.`,
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 text-xs font-medium text-[#D4AF37] hover:underline"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>Quick WhatsApp Enquiry ({settings.whatsapp})</span>
                </a>

                <div className="flex items-center gap-3 ml-auto">
                  <button
                    type="button"
                    onClick={handleClose}
                    className="px-4 py-2.5 text-sm font-medium text-neutral-300 hover:text-white cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="inline-flex items-center justify-center gap-2 px-6 py-2.5 bg-[#D4AF37] text-[#101010] font-semibold text-sm rounded-lg hover:bg-[#E5C76B] transition-colors cursor-pointer"
                  >
                    <span>
                      Proceed to Pay ₹
                      {selectedService ? selectedService.priceInr.toLocaleString('en-IN') : '50'}
                    </span>
                  </button>
                </div>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
