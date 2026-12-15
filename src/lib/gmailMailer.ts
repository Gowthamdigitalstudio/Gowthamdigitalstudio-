import { VALIDATION_LIMITS, type BusinessSettings, type ServiceItem } from '../types/studio';
import { clearCachedGmailAccessToken } from './firebase';

export function toPublicCustomerUrl(url: string): string {
  const trimmed = url.trim();
  if (!trimmed) return '';
  try {
    const parsed = new URL(trimmed);
    if (parsed.hostname.startsWith('ais-dev-')) {
      parsed.hostname = parsed.hostname.replace(/^ais-dev-/, 'ais-pre-');
    }
    return parsed.origin + (parsed.pathname === '/' ? '' : parsed.pathname);
  } catch {
    return trimmed.replace('://ais-dev-', '://ais-pre-');
  }
}

export function getDefaultShareWebsiteUrl(): string {
  if (typeof window === 'undefined') return '';
  return toPublicCustomerUrl(window.location.origin);
}

export function parseEmailList(rawInput: string): string[] {
  const tokens = rawInput
    .split(/[\s,;<>()]+/)
    .map((part) => part.trim().toLowerCase())
    .filter(Boolean);

  const unique = new Set<string>();
  for (const token of tokens) {
    if (VALIDATION_LIMITS.EMAIL_REGEX.test(token)) {
      unique.add(token);
    }
  }
  return Array.from(unique);
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function sanitizeHeaderValue(value: string): string {
  return value.replace(/[\r\n]+/g, ' ').trim();
}

function encodeSubjectUtf8(subject: string): string {
  const clean = sanitizeHeaderValue(subject);
  // Encode non-ASCII subjects (like ₹) using RFC 2047 UTF-8 Base64
  if (/^[\x20-\x7E]*$/.test(clean)) {
    return clean;
  }
  const bytes = new TextEncoder().encode(clean);
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return `=?UTF-8?B?${btoa(binary)}?=`;
}

function base64UrlEncodeUtf8(input: string): string {
  const bytes = new TextEncoder().encode(input);
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const chunk = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...chunk);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function buildDefaultInviteSubject(settings: BusinessSettings): string {
  return `Access ${settings.businessName} — Digital & Creative Services`;
}

export function buildDefaultInviteMessage(
  websiteUrl: string,
  settings: BusinessSettings,
  services: ServiceItem[],
): string {
  const activeServices = services.filter((s) => s.active).slice(0, 6);
  const serviceLines = activeServices
    .map((svc) => `• ${svc.title} — ₹${svc.priceInr.toLocaleString('en-IN')}`)
    .join('\n');

  return [
    `Hello,`,
    ``,
    `You now have direct access to the ${settings.businessName} website — your partner for creative design, presentations, data solutions, and digital business support.`,
    ``,
    `Open Website: ${websiteUrl}`,
    ``,
    `Available Services:`,
    serviceLines,
    ``,
    `Place an order directly online, share your project files, or connect via WhatsApp on ${settings.whatsapp}.`,
    ``,
    `Warm regards,`,
    `${settings.founderName}`,
    `${settings.businessName}`,
    `${settings.phone}`,
  ].join('\n');
}

function buildHtmlInviteBody(
  websiteUrl: string,
  messageText: string,
  settings: BusinessSettings,
  services: ServiceItem[],
): string {
  const activeServices = services.filter((s) => s.active).slice(0, 6);
  const paragraphsHtml = messageText
    .split(/\n{2,}/)
    .map(
      (block) =>
        `<p style="margin:0 0 14px;color:#E5E5E5;font-size:14px;line-height:1.65;">${escapeHtml(block).replace(/\n/g, '<br />')}</p>`,
    )
    .join('');

  const servicesRowsHtml = activeServices
    .map(
      (svc) => `
      <tr>
        <td style="padding:10px 12px;border-bottom:1px solid #2A2A2A;color:#FFFFFF;font-size:13px;">${escapeHtml(svc.title)}</td>
        <td style="padding:10px 12px;border-bottom:1px solid #2A2A2A;color:#D4AF37;font-size:13px;font-weight:600;text-align:right;white-space:nowrap;">&#8377;${svc.priceInr.toLocaleString('en-IN')}</td>
      </tr>`,
    )
    .join('');

  const safeUrl = escapeHtml(websiteUrl);
  const safeBiz = escapeHtml(settings.businessName);
  const safeFounder = escapeHtml(settings.founderName);
  const safePhone = escapeHtml(settings.phone);

  return `<!doctype html>
<html>
  <body style="margin:0;padding:24px;background-color:#0B0B0B;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:600px;margin:0 auto;background-color:#151515;border:1px solid #2C2C2C;border-radius:12px;overflow:hidden;">
      <tr>
        <td style="padding:28px 28px 20px;background-color:#101010;border-bottom:1px solid #2A2A2A;">
          <div style="color:#D4AF37;font-size:11px;letter-spacing:2px;text-transform:uppercase;margin-bottom:6px;">Website Access Invitation</div>
          <div style="color:#FFFFFF;font-size:22px;font-weight:700;letter-spacing:0.5px;">${safeBiz}</div>
        </td>
      </tr>
      <tr>
        <td style="padding:26px 28px;">
          ${paragraphsHtml}
          <div style="margin:24px 0;text-align:center;">
            <a href="${safeUrl}" target="_blank" rel="noopener noreferrer" style="display:inline-block;padding:13px 28px;background-color:#D4AF37;color:#101010;font-size:14px;font-weight:700;text-decoration:none;border-radius:8px;">
              Open ${safeBiz}
            </a>
          </div>
          ${
            activeServices.length > 0
              ? `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin-top:20px;background-color:#101010;border:1px solid #2A2A2A;border-radius:8px;">
                  <tr>
                    <th colspan="2" style="padding:10px 12px;text-align:left;color:#D4AF37;font-size:11px;letter-spacing:1.5px;text-transform:uppercase;border-bottom:1px solid #2A2A2A;">
                      Studio Services
                    </th>
                  </tr>
                  ${servicesRowsHtml}
                </table>`
              : ''
          }
        </td>
      </tr>
      <tr>
        <td style="padding:18px 28px;background-color:#101010;border-top:1px solid #2A2A2A;color:#A3A3A3;font-size:12px;">
          ${safeFounder} &middot; ${safeBiz} &middot; ${safePhone}
        </td>
      </tr>
    </table>
  </body>
</html>`;
}

export interface SendGmailBroadcastOptions {
  accessToken: string;
  senderEmail?: string | null;
  recipients: string[];
  subject: string;
  messageText: string;
  websiteUrl: string;
  settings: BusinessSettings;
  services: ServiceItem[];
  deliveryMode: 'bcc' | 'individual';
  onProgress?: (sent: number, total: number) => void;
}

export interface SendGmailBroadcastResult {
  sentCount: number;
  failedRecipients: { email: string; reason: string }[];
}

async function sendRawGmailMessage(accessToken: string, rawMime: string): Promise<void> {
  const response = await fetch('https://gmail.googleapis.com/gmail/v1/users/me/messages/send', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      raw: base64UrlEncodeUtf8(rawMime),
    }),
  });

  if (response.status === 401 || response.status === 403) {
    clearCachedGmailAccessToken();
    throw new Error('Gmail authorization expired or missing permission. Please reconnect Gmail and try again.');
  }

  if (!response.ok) {
    const errText = await response.text().catch(() => '');
    throw new Error(errText || `Gmail send failed with status ${response.status}.`);
  }
}

function buildMimeEmail(params: {
  toHeader: string;
  bccHeader?: string;
  subject: string;
  plainText: string;
  htmlBody: string;
}): string {
  const boundary = `gds_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
  const headers = [
    `To: ${sanitizeHeaderValue(params.toHeader)}`,
    ...(params.bccHeader ? [`Bcc: ${sanitizeHeaderValue(params.bccHeader)}`] : []),
    `Subject: ${encodeSubjectUtf8(params.subject)}`,
    'MIME-Version: 1.0',
    `Content-Type: multipart/alternative; boundary="${boundary}"`,
  ];

  return [
    ...headers,
    '',
    `--${boundary}`,
    'Content-Type: text/plain; charset="UTF-8"',
    'Content-Transfer-Encoding: 8bit',
    '',
    params.plainText,
    '',
    `--${boundary}`,
    'Content-Type: text/html; charset="UTF-8"',
    'Content-Transfer-Encoding: 8bit',
    '',
    params.htmlBody,
    '',
    `--${boundary}--`,
  ].join('\r\n');
}

export async function sendWebsiteAccessEmails(
  options: SendGmailBroadcastOptions,
): Promise<SendGmailBroadcastResult> {
  const {
    accessToken,
    senderEmail,
    recipients,
    subject,
    messageText,
    websiteUrl,
    settings,
    services,
    deliveryMode,
    onProgress,
  } = options;

  const htmlBody = buildHtmlInviteBody(websiteUrl, messageText, settings, services);

  if (deliveryMode === 'bcc') {
    const chunkSize = 50;
    let sentCount = 0;
    const failedRecipients: { email: string; reason: string }[] = [];

    for (let i = 0; i < recipients.length; i += chunkSize) {
      const batch = recipients.slice(i, i + chunkSize);
      const toAddress = senderEmail || batch[0];
      const bccList = senderEmail ? batch : batch.slice(1);
      const rawMime = buildMimeEmail({
        toHeader: toAddress,
        bccHeader: bccList.length > 0 ? bccList.join(', ') : undefined,
        subject,
        plainText: messageText,
        htmlBody,
      });

      try {
        await sendRawGmailMessage(accessToken, rawMime);
        sentCount += batch.length;
        onProgress?.(sentCount, recipients.length);
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Failed to send batch';
        for (const email of batch) {
          failedRecipients.push({ email, reason: msg });
        }
        if (msg.toLowerCase().includes('authorization')) {
          throw err;
        }
      }
    }

    return { sentCount, failedRecipients };
  }

  // Individual 1-by-1 delivery
  let sentCount = 0;
  const failedRecipients: { email: string; reason: string }[] = [];

  for (const email of recipients) {
    const rawMime = buildMimeEmail({
      toHeader: email,
      subject,
      plainText: messageText,
      htmlBody,
    });
    try {
      await sendRawGmailMessage(accessToken, rawMime);
      sentCount += 1;
      onProgress?.(sentCount, recipients.length);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to send';
      if (msg.toLowerCase().includes('authorization')) {
        throw err;
      }
      failedRecipients.push({ email, reason: msg });
    }
  }

  return { sentCount, failedRecipients };
}

export function buildMailtoShareUrl(recipients: string[], subject: string, body: string): string {
  const bccParam = recipients.length > 0 ? `bcc=${encodeURIComponent(recipients.join(','))}&` : '';
  return `mailto:?${bccParam}subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

export function buildGmailWebComposeUrl(
  recipients: string[],
  subject: string,
  body: string,
): string {
  const params = new URLSearchParams({
    view: 'cm',
    fs: '1',
    su: subject,
    body,
  });
  if (recipients.length > 0) {
    params.set('bcc', recipients.join(','));
  }
  return `https://mail.google.com/mail/?${params.toString()}`;
}
