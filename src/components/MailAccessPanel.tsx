import {
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  Loader2,
  Mail,
  MessageCircle,
  RotateCcw,
  Send,
  ShieldCheck,
  Trash2,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import {
  BOOTSTRAPPED_ADMIN_EMAIL,
  connectGmailAccess,
  getCachedGmailAccessToken,
  getCachedGmailEmail,
  subscribeGmailTokenState,
} from '../lib/firebase';
import {
  buildDefaultInviteMessage,
  buildDefaultInviteSubject,
  buildGmailWebComposeUrl,
  buildMailtoShareUrl,
  getDefaultShareWebsiteUrl,
  parseEmailList,
  sendWebsiteAccessEmails,
  toPublicCustomerUrl,
} from '../lib/gmailMailer';
import { formatWhatsAppUrl } from '../lib/studioApi';
import { UpiQrCode } from './UpiQrCode';
import type {
  BusinessSettings,
  EnquiryRecord,
  OrderRecord,
  ServiceItem,
} from '../types/studio';

interface MailAccessPanelProps {
  settings: BusinessSettings;
  services: ServiceItem[];
  orders: OrderRecord[];
  enquiries: EnquiryRecord[];
  senderEmail?: string | null;
  onNotify: (type: 'success' | 'error', text: string) => void;
}

const STORAGE_KEY = 'gds_mail_access_recipients';

function loadSavedRecipients(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x) => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export function MailAccessPanel({
  settings,
  services,
  orders,
  enquiries,
  senderEmail,
  onNotify,
}: MailAccessPanelProps) {
  const [websiteUrl, setWebsiteUrl] = useState<string>(() => getDefaultShareWebsiteUrl());
  const [recipients, setRecipients] = useState<string[]>(() => loadSavedRecipients());
  const [rawEmailInput, setRawEmailInput] = useState('');

  const [subject, setSubject] = useState(() => buildDefaultInviteSubject(settings));
  const [messageText, setMessageText] = useState(() =>
    buildDefaultInviteMessage(getDefaultShareWebsiteUrl(), settings, services),
  );
  const [deliveryMode, setDeliveryMode] = useState<'bcc' | 'individual'>('bcc');

  const [hasGmailToken, setHasGmailToken] = useState<boolean>(() =>
    Boolean(getCachedGmailAccessToken()),
  );
  const [connectedGmailEmail, setConnectedGmailEmail] = useState<string | null>(() =>
    getCachedGmailEmail(),
  );
  const [connectingGmail, setConnectingGmail] = useState(false);

  const [confirmOpen, setConfirmOpen] = useState(false);
  const [pendingRecipients, setPendingRecipients] = useState<string[]>([]);
  const [sending, setSending] = useState(false);
  const [sendProgress, setSendProgress] = useState<{ sent: number; total: number } | null>(null);
  const [copiedKey, setCopiedKey] = useState<'link' | 'invite' | null>(null);

  useEffect(() => {
    return subscribeGmailTokenState((hasToken) => {
      setHasGmailToken(hasToken);
      setConnectedGmailEmail(getCachedGmailEmail());
    });
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(recipients));
    } catch {
      // Ignore storage quota errors
    }
  }, [recipients]);

  const mergeEmailsIntoList = (emailsToAdd: string[]): string[] => {
    const combined = Array.from(new Set([...recipients, ...emailsToAdd]));
    setRecipients(combined);
    return combined;
  };

  const handleAddEmails = () => {
    const parsed = parseEmailList(rawEmailInput);
    if (parsed.length === 0) {
      onNotify('error', 'Enter at least one valid email address (separated by comma, space, or line).');
      return;
    }
    const prevCount = recipients.length;
    const next = mergeEmailsIntoList(parsed);
    const addedCount = next.length - prevCount;
    setRawEmailInput('');
    onNotify(
      'success',
      addedCount > 0
        ? `Added ${addedCount} recipient${addedCount === 1 ? '' : 's'} to your mail list.`
        : 'All entered emails are already in the recipient list.',
    );
  };

  const handleImportStudioContacts = () => {
    const pool = [
      ...orders.map((o) => o.email),
      ...enquiries.map((e) => e.email),
    ].join('\n');
    const parsed = parseEmailList(pool);
    if (parsed.length === 0) {
      onNotify('error', 'No customer or enquiry email addresses found yet.');
      return;
    }
    const prevCount = recipients.length;
    const next = mergeEmailsIntoList(parsed);
    const addedCount = next.length - prevCount;
    onNotify(
      'success',
      addedCount > 0
        ? `Imported ${addedCount} contact${addedCount === 1 ? '' : 's'} from Orders & Enquiries.`
        : `All ${parsed.length} studio contacts are already in your list.`,
    );
  };

  const handleRemoveRecipient = (emailToRemove: string) => {
    setRecipients((prev) => prev.filter((e) => e !== emailToRemove));
  };

  const handleResetTemplate = () => {
    const url = websiteUrl.trim() || getDefaultShareWebsiteUrl();
    setSubject(buildDefaultInviteSubject(settings));
    setMessageText(buildDefaultInviteMessage(url, settings, services));
    onNotify('success', 'Invitation message refreshed with live website link and services.');
  };

  const handleConnectGmail = async () => {
    setConnectingGmail(true);
    try {
      await connectGmailAccess(BOOTSTRAPPED_ADMIN_EMAIL);
      const acct = getCachedGmailEmail() || BOOTSTRAPPED_ADMIN_EMAIL;
      setConnectedGmailEmail(acct);
      onNotify('success', `Gmail sending access connected (${acct}).`);
    } catch {
      onNotify('error', 'Could not connect Gmail sending permission. Please allow popup access and try again.');
    } finally {
      setConnectingGmail(false);
    }
  };

  const handleCopy = async (kind: 'link' | 'invite') => {
    const cleanUrl = websiteUrl.trim() || getDefaultShareWebsiteUrl();
    const text = kind === 'link' ? cleanUrl : `${subject}\n\n${messageText}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(kind);
      setTimeout(() => setCopiedKey((prev) => (prev === kind ? null : prev)), 2500);
    } catch {
      onNotify('error', 'Clipboard copy failed. You can select and copy the text manually.');
    }
  };

  const handleRequestBroadcast = (e: FormEvent) => {
    e.preventDefault();

    // Auto-merge any valid emails still typed in the quick-input box for true 1-click flow
    let targetList = recipients;
    if (rawEmailInput.trim()) {
      const parsedPending = parseEmailList(rawEmailInput);
      if (parsedPending.length > 0) {
        targetList = mergeEmailsIntoList(parsedPending);
        setRawEmailInput('');
      }
    }

    if (targetList.length === 0) {
      onNotify('error', 'Add at least one email address or import studio contacts first.');
      return;
    }
    if (!websiteUrl.trim()) {
      onNotify('error', 'Enter the website URL to share.');
      return;
    }
    if (!subject.trim() || !messageText.trim()) {
      onNotify('error', 'Subject and invitation message cannot be empty.');
      return;
    }

    setPendingRecipients(targetList);
    setConfirmOpen(true);
  };

  const handleConfirmAndSend = async () => {
    setSending(true);
    setSendProgress({ sent: 0, total: pendingRecipients.length });

    try {
      let token = getCachedGmailAccessToken();
      if (!token) {
        token = await connectGmailAccess(BOOTSTRAPPED_ADMIN_EMAIL);
      }

      const activeSender = getCachedGmailEmail() || senderEmail || BOOTSTRAPPED_ADMIN_EMAIL;
      const result = await sendWebsiteAccessEmails({
        accessToken: token,
        senderEmail: activeSender,
        recipients: pendingRecipients,
        subject: subject.trim(),
        messageText: messageText.trim(),
        websiteUrl: websiteUrl.trim(),
        settings,
        services,
        deliveryMode,
        onProgress: (sent, total) => setSendProgress({ sent, total }),
      });

      setConfirmOpen(false);

      if (result.failedRecipients.length === 0) {
        onNotify(
          'success',
          `Website access email sent to ${result.sentCount} recipient${result.sentCount === 1 ? '' : 's'} via Gmail.`,
        );
      } else {
        onNotify(
          'error',
          `Sent to ${result.sentCount}, failed for ${result.failedRecipients.length} (${result.failedRecipients[0].reason}).`,
        );
      }
    } catch (err) {
      setConfirmOpen(false);
      onNotify(
        'error',
        err instanceof Error ? err.message : 'Unable to send website access emails.',
      );
    } finally {
      setSending(false);
      setSendProgress(null);
    }
  };

  const effectivePreviewUrl = websiteUrl.trim() || getDefaultShareWebsiteUrl();
  const effectiveList =
    rawEmailInput.trim().length > 0
      ? Array.from(new Set([...recipients, ...parseEmailList(rawEmailInput)]))
      : recipients;

  const mailtoUrl = buildMailtoShareUrl(effectiveList, subject, messageText);
  const gmailWebUrl = buildGmailWebComposeUrl(effectiveList, subject, messageText);
  const whatsappBroadcastUrl = formatWhatsAppUrl(
    '',
    `${subject}\n\n${messageText}`,
  ).replace('https://wa.me/?', 'https://wa.me/?');

  const activeServices = services.filter((s) => s.active).slice(0, 6);
  const isPrivateDevUrl = effectivePreviewUrl.includes('://ais-dev-');

  return (
    <div className="space-y-8">
      {/* Public Customer Access Link & QR Banner */}
      <div className="bg-[#1C1C1C] border border-[#D4AF37]/40 rounded-xl p-5 sm:p-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div className="space-y-2 flex-1 min-w-0">
          <p className="text-xs font-medium uppercase tracking-[0.18em] text-[#D4AF37]">
            Public Customer Website Link
          </p>
          <h3 className="font-display text-2xl font-semibold text-white">
            Share Direct Customer Access
          </h3>
          <p className="text-xs text-neutral-300 leading-relaxed max-w-2xl">
            {effectivePreviewUrl.includes('.run.app') ? (
              <>
                Share the public <span className="font-mono-data text-white">ais-pre</span> link
                below so customers can browse services, scan your Navi QR, and place orders without
                needing AI Studio access.
              </>
            ) : (
              <>
                Share your live website link below so customers can browse services, scan your Navi
                QR, and place orders directly from any browser or mobile device.
              </>
            )}
          </p>
          <div className="pt-1 flex flex-wrap items-center gap-2.5">
            <code className="px-3 py-2 bg-[#101010] border border-white/15 rounded-lg text-xs text-[#D4AF37] font-mono-data break-all">
              {effectivePreviewUrl}
            </code>
            <button
              type="button"
              onClick={() => handleCopy('link')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#D4AF37] text-[#101010] text-xs font-semibold rounded-lg hover:bg-[#E5C76B] cursor-pointer whitespace-nowrap shrink-0"
            >
              {copiedKey === 'link' ? (
                <>
                  <Check className="w-3.5 h-3.5" />
                  <span>Copied Link</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copy Customer Link</span>
                </>
              )}
            </button>
            <a
              href={effectivePreviewUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#101010] border border-white/15 text-xs font-medium text-white rounded-lg hover:border-[#D4AF37] whitespace-nowrap shrink-0"
            >
              <ExternalLink className="w-3.5 h-3.5 text-[#D4AF37]" />
              <span>Open Customer View</span>
            </a>
          </div>
        </div>

        <div className="shrink-0 flex flex-col items-center gap-1.5 self-center md:self-auto">
          <UpiQrCode
            upiLink={effectivePreviewUrl}
            label="Scan to Open Website"
            size={120}
          />
          <span className="text-[11px] text-neutral-400">Scan to open website</span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Broadcast Controls & Recipient Manager */}
        <form
          onSubmit={handleRequestBroadcast}
          className="lg:col-span-7 bg-[#1C1C1C] border border-white/10 rounded-xl p-6 sm:p-8 space-y-6"
        >
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h3 className="font-display text-2xl font-semibold text-white">
                Mail Website Access in One Click
              </h3>
              <p className="text-xs text-neutral-400 mt-1">
                Send your live website link, services, and instant order portal to everyone at once.
              </p>
            </div>

            {hasGmailToken ? (
              <div className="flex flex-wrap items-center gap-2.5">
                <div className="inline-flex items-center gap-1.5 text-xs text-emerald-400 font-medium">
                  <ShieldCheck className="w-4 h-4 shrink-0" />
                  <span className="font-mono-data">
                    {connectedGmailEmail || senderEmail || BOOTSTRAPPED_ADMIN_EMAIL}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={handleConnectGmail}
                  disabled={connectingGmail}
                  className="px-2.5 py-1 bg-[#101010] border border-white/15 text-[11px] text-neutral-300 rounded-md hover:border-[#D4AF37] hover:text-white cursor-pointer whitespace-nowrap shrink-0"
                >
                  {connectingGmail ? 'Switching...' : 'Switch Gmail'}
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={handleConnectGmail}
                disabled={connectingGmail}
                className="inline-flex items-center gap-2.5 px-4 py-2 bg-white text-[#1F1F1F] text-xs font-medium rounded-lg hover:bg-neutral-100 transition-colors shadow-sm cursor-pointer whitespace-nowrap shrink-0"
              >
                <svg className="w-4 h-4 shrink-0" viewBox="0 0 48 48" aria-hidden="true">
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
                <span>
                  {connectingGmail ? 'Connecting...' : `Connect ${BOOTSTRAPPED_ADMIN_EMAIL}`}
                </span>
              </button>
            )}
          </div>

          {/* Website URL */}
          <div>
            <label
              htmlFor="mail-website-url"
              className="block text-xs font-medium text-neutral-300 mb-1.5"
            >
              Website Access URL *
            </label>
            <div className="flex flex-wrap sm:flex-nowrap gap-2">
              <input
                id="mail-website-url"
                type="url"
                required
                value={websiteUrl}
                onChange={(e) => setWebsiteUrl(e.target.value)}
                placeholder="https://your-studio-website.vercel.app"
                className="flex-1 min-w-0 px-3.5 py-2.5 bg-[#101010] border border-white/15 rounded-lg text-sm text-white font-mono-data focus:outline-none focus:border-[#D4AF37]"
              />
              <button
                type="button"
                onClick={() => handleCopy('link')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 bg-[#101010] border border-white/15 text-xs font-medium text-neutral-200 rounded-lg hover:border-[#D4AF37] whitespace-nowrap shrink-0 cursor-pointer"
              >
                {copiedKey === 'link' ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5 text-[#D4AF37]" />
                    <span>Copy Link</span>
                  </>
                )}
              </button>
            </div>
            {isPrivateDevUrl && (
              <div className="mt-2 p-2.5 rounded-lg bg-amber-500/10 border border-amber-500/40 flex flex-wrap items-center justify-between gap-2 text-xs text-amber-200">
                <span>
                  This looks like a private developer preview URL (`ais-dev-`). Customers need the
                  public `ais-pre-` link.
                </span>
                <button
                  type="button"
                  onClick={() => {
                    const pubUrl = toPublicCustomerUrl(websiteUrl);
                    setWebsiteUrl(pubUrl);
                    setMessageText(buildDefaultInviteMessage(pubUrl, settings, services));
                  }}
                  className="px-2.5 py-1 bg-[#D4AF37] text-[#101010] font-semibold rounded hover:bg-[#E5C76B] cursor-pointer whitespace-nowrap shrink-0"
                >
                  Use Public Customer Link
                </button>
              </div>
            )}
          </div>

          {/* Recipients Manager */}
          <div className="space-y-3 p-4 bg-[#101010] border border-white/10 rounded-xl">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-medium text-white">
                <Users className="w-4 h-4 text-[#D4AF37]" />
                <span>Recipients</span>
                <span className="text-neutral-400 tabular-nums">({effectiveList.length})</span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleImportStudioContacts}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#D4AF37]/15 border border-[#D4AF37]/40 text-[#D4AF37] text-xs font-medium rounded-lg hover:bg-[#D4AF37]/25 cursor-pointer whitespace-nowrap shrink-0"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  <span>Pull Orders &amp; Enquiries</span>
                </button>
                {recipients.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setRecipients([])}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs text-neutral-400 hover:text-red-400 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Clear</span>
                  </button>
                )}
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-2">
              <textarea
                rows={2}
                value={rawEmailInput}
                onChange={(e) => setRawEmailInput(e.target.value)}
                placeholder="Paste emails separated by comma, space, or new line (e.g. client1@gmail.com, client2@gmail.com)"
                aria-label="Paste recipient email addresses"
                className="flex-1 px-3.5 py-2 bg-[#161616] border border-white/15 rounded-lg text-xs text-white placeholder-neutral-500 focus:outline-none focus:border-[#D4AF37]"
              />
              <button
                type="button"
                onClick={handleAddEmails}
                className="px-4 py-2 bg-[#1C1C1C] border border-white/15 text-xs font-medium text-white rounded-lg hover:border-[#D4AF37] whitespace-nowrap shrink-0 cursor-pointer"
              >
                Add to List
              </button>
            </div>

            {recipients.length > 0 ? (
              <div className="flex flex-wrap gap-1.5 max-h-36 overflow-y-auto pt-1">
                {recipients.map((email) => (
                  <span
                    key={email}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-[#1C1C1C] border border-white/10 rounded-md text-xs text-neutral-200"
                  >
                    <span className="font-mono-data">{email}</span>
                    <button
                      type="button"
                      onClick={() => handleRemoveRecipient(email)}
                      aria-label={`Remove ${email}`}
                      className="text-neutral-400 hover:text-red-400 cursor-pointer"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}
              </div>
            ) : (
              <p className="text-xs text-neutral-500">
                No saved recipients yet. Paste emails above or click &ldquo;Pull Orders &amp;
                Enquiries&rdquo;.
              </p>
            )}
          </div>

          {/* Subject & Message */}
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-3">
              <label
                htmlFor="mail-subject"
                className="block text-xs font-medium text-neutral-300"
              >
                Email Subject *
              </label>
              <button
                type="button"
                onClick={handleResetTemplate}
                className="inline-flex items-center gap-1 text-xs text-[#D4AF37] hover:underline cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Refresh Invite Text</span>
              </button>
            </div>
            <input
              id="mail-subject"
              type="text"
              required
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-[#101010] border border-white/15 rounded-lg text-sm text-white focus:outline-none focus:border-[#D4AF37]"
            />

            <div>
              <label
                htmlFor="mail-body"
                className="block text-xs font-medium text-neutral-300 mb-1.5"
              >
                Email Message *
              </label>
              <textarea
                id="mail-body"
                rows={6}
                required
                value={messageText}
                onChange={(e) => setMessageText(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-[#101010] border border-white/15 rounded-lg text-xs text-white leading-relaxed focus:outline-none focus:border-[#D4AF37]"
              />
            </div>
          </div>

          {/* Delivery Mode */}
          <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 bg-[#101010] border border-white/10 rounded-lg text-xs">
            <span className="text-neutral-300 font-medium">Delivery Privacy:</span>
            <div className="flex flex-wrap items-center gap-4">
              <label className="inline-flex items-center gap-2 text-neutral-200 cursor-pointer">
                <input
                  type="radio"
                  name="deliveryMode"
                  checked={deliveryMode === 'bcc'}
                  onChange={() => setDeliveryMode('bcc')}
                  className="accent-[#D4AF37]"
                />
                <span>1-Click Private BCC (Instant)</span>
              </label>
              <label className="inline-flex items-center gap-2 text-neutral-200 cursor-pointer">
                <input
                  type="radio"
                  name="deliveryMode"
                  checked={deliveryMode === 'individual'}
                  onChange={() => setDeliveryMode('individual')}
                  className="accent-[#D4AF37]"
                />
                <span>Send 1-by-1 Individually</span>
              </label>
            </div>
          </div>

          {/* Primary 1-Click Send & Fallback Share Buttons */}
          <div className="space-y-3 pt-1">
            <button
              type="submit"
              disabled={sending}
              className="w-full inline-flex items-center justify-center gap-2 py-3.5 px-6 bg-[#D4AF37] text-[#101010] font-semibold text-sm rounded-lg hover:bg-[#E5C76B] disabled:opacity-60 transition-colors cursor-pointer"
            >
              <Send className="w-4 h-4" />
              <span>
                Send Website Access to Everyone
                {effectiveList.length > 0 ? ` (${effectiveList.length})` : ''}
              </span>
            </button>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <a
                href={gmailWebUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 bg-[#101010] border border-white/15 text-xs text-neutral-200 rounded-lg hover:border-[#D4AF37] hover:text-white transition-colors"
              >
                <ExternalLink className="w-3.5 h-3.5 text-[#D4AF37]" />
                <span>Gmail Web</span>
              </a>

              <a
                href={mailtoUrl}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 bg-[#101010] border border-white/15 text-xs text-neutral-200 rounded-lg hover:border-[#D4AF37] hover:text-white transition-colors"
              >
                <Mail className="w-3.5 h-3.5 text-[#D4AF37]" />
                <span>Mail App</span>
              </a>

              <a
                href={whatsappBroadcastUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 bg-[#101010] border border-white/15 text-xs text-neutral-200 rounded-lg hover:border-[#D4AF37] hover:text-white transition-colors"
              >
                <MessageCircle className="w-3.5 h-3.5 text-[#D4AF37]" />
                <span>WhatsApp</span>
              </a>

              <button
                type="button"
                onClick={() => handleCopy('invite')}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 bg-[#101010] border border-white/15 text-xs text-neutral-200 rounded-lg hover:border-[#D4AF37] hover:text-white transition-colors cursor-pointer"
              >
                {copiedKey === 'invite' ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Copied!</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5 text-[#D4AF37]" />
                    <span>Copy Invite</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </form>

        {/* Right: Live Email Preview */}
        <div className="lg:col-span-5 bg-[#1C1C1C] border border-[#D4AF37]/30 rounded-xl overflow-hidden">
          <div className="px-5 py-3.5 bg-[#101010] border-b border-white/10 flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wider text-[#D4AF37]">
              Email Invitation Preview
            </span>
            <span className="text-xs text-neutral-400 tabular-nums">
              {effectiveList.length} recipient{effectiveList.length === 1 ? '' : 's'}
            </span>
          </div>

          <div className="p-5 sm:p-6 bg-[#121212] space-y-4">
            <div className="pb-3 border-b border-white/10">
              <p className="text-[11px] uppercase tracking-[0.2em] text-[#D4AF37]">
                Website Access Invitation
              </p>
              <h4 className="font-display text-xl font-bold text-white mt-0.5">
                {settings.businessName}
              </h4>
              <p className="text-xs text-neutral-400 mt-1 truncate">Subject: {subject}</p>
            </div>

            <div className="text-xs text-neutral-300 whitespace-pre-wrap leading-relaxed max-h-48 overflow-y-auto">
              {messageText}
            </div>

            <div className="pt-2 text-center">
              <span className="inline-block px-5 py-2.5 bg-[#D4AF37] text-[#101010] text-xs font-bold rounded-lg">
                Open {settings.businessName}
              </span>
              <p className="font-mono-data text-[11px] text-neutral-500 mt-1.5 truncate">
                {effectivePreviewUrl}
              </p>
            </div>

            {activeServices.length > 0 && (
              <div className="bg-[#181818] border border-white/10 rounded-lg p-3 space-y-1.5">
                <p className="text-[11px] font-medium uppercase tracking-wider text-[#D4AF37] pb-1 border-b border-white/10">
                  Included Services Menu
                </p>
                {activeServices.map((svc) => (
                  <div key={svc.id} className="flex items-center justify-between text-xs">
                    <span className="text-neutral-200 truncate pr-3">{svc.title}</span>
                    <span className="text-[#D4AF37] font-semibold tabular-nums shrink-0">
                      ₹{svc.priceInr.toLocaleString('en-IN')}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Mandatory Confirmation Dialog Before Sending Emails */}
      {confirmOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="confirm-mail-title"
        >
          <div className="bg-[#181818] border border-[#D4AF37]/40 rounded-xl max-w-lg w-full p-6 sm:p-7 space-y-5">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-medium uppercase tracking-widest text-[#D4AF37]">
                  Confirm Email Broadcast
                </p>
                <h4
                  id="confirm-mail-title"
                  className="font-display text-2xl font-semibold text-white mt-1"
                >
                  Send to {pendingRecipients.length} Recipient
                  {pendingRecipients.length === 1 ? '' : 's'}?
                </h4>
              </div>
              {!sending && (
                <button
                  type="button"
                  onClick={() => setConfirmOpen(false)}
                  aria-label="Close confirmation dialog"
                  className="p-1.5 text-neutral-400 hover:text-white cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              )}
            </div>

            <div className="space-y-3 text-xs bg-[#101010] border border-white/10 rounded-lg p-4">
              <div>
                <span className="text-neutral-400">From Gmail: </span>
                <span className="text-white font-medium">
                  {connectedGmailEmail || senderEmail || BOOTSTRAPPED_ADMIN_EMAIL}
                </span>
              </div>
              <div>
                <span className="text-neutral-400">Subject: </span>
                <span className="text-white">{subject}</span>
              </div>
              <div>
                <span className="text-neutral-400">Website URL: </span>
                <span className="font-mono-data text-[#D4AF37] break-all">{websiteUrl}</span>
              </div>
              <div>
                <span className="text-neutral-400">Mode: </span>
                <span className="text-white">
                  {deliveryMode === 'bcc'
                    ? 'Private BCC (recipients do not see each other)'
                    : 'Individual 1-by-1 emails'}
                </span>
              </div>
              <div className="pt-2 border-t border-white/10">
                <p className="text-neutral-400 mb-1.5">
                  Recipients ({pendingRecipients.length}):
                </p>
                <div className="max-h-28 overflow-y-auto font-mono-data text-[11px] text-neutral-200 space-y-0.5">
                  {pendingRecipients.map((r) => (
                    <div key={r}>{r}</div>
                  ))}
                </div>
              </div>
            </div>

            {sendProgress && (
              <div className="flex items-center gap-2.5 text-xs text-[#D4AF37]">
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>
                  Sending emails ({sendProgress.sent} / {sendProgress.total})...
                </span>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-end gap-3 pt-1">
              <button
                type="button"
                disabled={sending}
                onClick={() => setConfirmOpen(false)}
                className="px-4 py-2.5 text-xs font-medium text-neutral-300 border border-white/15 rounded-lg hover:text-white disabled:opacity-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={sending}
                onClick={handleConfirmAndSend}
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#D4AF37] text-[#101010] text-xs font-semibold rounded-lg hover:bg-[#E5C76B] disabled:opacity-60 cursor-pointer"
              >
                {sending ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <CheckCircle2 className="w-4 h-4" />
                )}
                <span>{sending ? 'Sending...' : 'Confirm & Send Emails'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
