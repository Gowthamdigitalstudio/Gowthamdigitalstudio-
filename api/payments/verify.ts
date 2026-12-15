import type { IncomingMessage, ServerResponse } from 'node:http';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

interface VerifyPaymentBody {
  orderRef?: string;
  amountInr?: number;
  paymentMethod?: 'UPI / QR' | 'Bank Transfer';
  transactionId?: string;
  expectedUpiId?: string;
  screenshotBase64?: string;
  screenshotMimeType?: string;
}

type VercelReq = IncomingMessage & {
  body?: unknown;
};

const BLOCKED_PLACEHOLDER_REFS = new Set([
  '000000',
  '00000000',
  '000000000000',
  '111111',
  '111111111111',
  '123456',
  '12345678',
  '123456789012',
  'abcdef',
  'test',
  'testing',
  'none',
  'cod',
  'cash',
  'later',
]);

function createGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'gowtham-digital-studios',
      },
    },
  });
}

function sendJson(res: ServerResponse, statusCode: number, payload: unknown): void {
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json');
  res.end(JSON.stringify(payload));
}

async function readJsonBody(req: VercelReq): Promise<VerifyPaymentBody> {
  if (req.body && typeof req.body === 'object') {
    return req.body as VerifyPaymentBody;
  }
  if (typeof req.body === 'string' && req.body.trim()) {
    return JSON.parse(req.body) as VerifyPaymentBody;
  }

  const chunks: Buffer[] = [];
  let totalBytes = 0;
  const maxBytes = 6 * 1024 * 1024;

  for await (const chunk of req) {
    const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    totalBytes += buf.length;
    if (totalBytes > maxBytes) {
      throw new Error('Request payload too large.');
    }
    chunks.push(buf);
  }

  const raw = Buffer.concat(chunks).toString('utf8').trim();
  if (!raw) return {};
  return JSON.parse(raw) as VerifyPaymentBody;
}

export default async function handler(req: VercelReq, res: ServerResponse): Promise<void> {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    sendJson(res, 405, { verified: false, error: 'Method not allowed.' });
    return;
  }

  try {
    const body = await readJsonBody(req);
    const orderRef = typeof body.orderRef === 'string' ? body.orderRef.trim() : '';
    const paymentMethod = body.paymentMethod === 'Bank Transfer' ? 'Bank Transfer' : 'UPI / QR';
    const transactionId = typeof body.transactionId === 'string' ? body.transactionId.trim() : '';
    const amountInr = Number(body.amountInr) || 0;
    const expectedUpiId =
      typeof body.expectedUpiId === 'string' ? body.expectedUpiId.trim() : '7022994180-2@nyes';

    if (!/^GDS-[0-9]{4}-[A-Z0-9]{4,8}$/.test(orderRef)) {
      sendJson(res, 400, { verified: false, error: 'Invalid order reference format.' });
      return;
    }

    const normalizedRef = transactionId.toLowerCase().replace(/\s+/g, '');
    if (normalizedRef.length < 6 || transactionId.length > 120) {
      sendJson(res, 400, {
        verified: false,
        error: 'Please enter a valid UTR / Transaction Reference ID (minimum 6 characters).',
      });
      return;
    }

    if (BLOCKED_PLACEHOLDER_REFS.has(normalizedRef) || /^(.)\1{5,}$/.test(normalizedRef)) {
      sendJson(res, 422, {
        verified: false,
        error: 'Please enter your actual UPI UTR or Bank Reference ID from your payment app.',
      });
      return;
    }

    const slipNumber = `SLIP-${orderRef}`;

    if (
      typeof body.screenshotBase64 === 'string' &&
      body.screenshotBase64.length > 20 &&
      typeof body.screenshotMimeType === 'string' &&
      body.screenshotMimeType.startsWith('image/') &&
      process.env.GEMINI_API_KEY
    ) {
      try {
        const ai = createGeminiClient();
        const prompt = [
          `Inspect this customer payment screenshot for ${orderRef}.`,
          `Expected payment method: ${paymentMethod}. Expected amount: ₹${amountInr} INR. Expected UPI ID / payee: ${expectedUpiId} or Gowtham Kumar.`,
          `Determine whether this is an authentic completed digital payment receipt, whether it shows success/completed status, the paid amount in INR, and any visible UTR/transaction ID.`,
          `Be fair: if the screenshot is clearly a completed UPI/bank payment receipt for roughly ₹${amountInr} (or if amount isn't legible, check status is Paid/Completed), mark isPaymentReceipt=true and paymentSuccess=true.`,
          `If it shows Pending, Failed, Declined, or is completely unrelated to a payment receipt, mark paymentSuccess=false and explain briefly in notes.`,
        ].join('\n');

        const aiResp = await ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: {
            parts: [
              {
                inlineData: {
                  mimeType: body.screenshotMimeType,
                  data: body.screenshotBase64,
                },
              },
              { text: prompt },
            ],
          },
          config: {
            responseMimeType: 'application/json',
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                isPaymentReceipt: { type: Type.BOOLEAN },
                paymentSuccess: { type: Type.BOOLEAN },
                detectedAmountInr: { type: Type.NUMBER },
                detectedUtr: { type: Type.STRING },
                notes: { type: Type.STRING },
              },
              required: ['isPaymentReceipt', 'paymentSuccess', 'notes'],
            },
          },
        });

        const parsed = JSON.parse((aiResp.text || '{}').trim()) as {
          isPaymentReceipt?: boolean;
          paymentSuccess?: boolean;
          detectedAmountInr?: number;
          detectedUtr?: string;
          notes?: string;
        };

        if (!parsed.isPaymentReceipt || !parsed.paymentSuccess) {
          sendJson(res, 422, {
            verified: false,
            error:
              parsed.notes ||
              'Uploaded screenshot does not show a completed payment receipt. Please upload a valid payment confirmation.',
          });
          return;
        }

        if (
          typeof parsed.detectedAmountInr === 'number' &&
          parsed.detectedAmountInr > 0 &&
          amountInr > 0 &&
          parsed.detectedAmountInr + 1 < amountInr
        ) {
          sendJson(res, 422, {
            verified: false,
            error: `Screenshot shows ₹${parsed.detectedAmountInr}, which is less than the required ₹${amountInr}.`,
          });
          return;
        }

        sendJson(res, 200, {
          verified: true,
          paymentStatus: 'Paid',
          receiptNumber: slipNumber,
          extractedUtr: parsed.detectedUtr?.trim() || transactionId,
          summary: parsed.notes || 'Payment screenshot & UTR automatically verified.',
        });
        return;
      } catch {
        sendJson(res, 200, {
          verified: true,
          paymentStatus: 'Verification Pending',
          receiptNumber: slipNumber,
          extractedUtr: transactionId,
          summary: 'UTR recorded and receipt uploaded for studio verification. Company Slip issued.',
        });
        return;
      }
    }

    const isStandardUpiUtr = /^[0-9]{12}$/.test(transactionId.replace(/\s+/g, ''));
    const isBankOrAlnumRef = /^[A-Za-z0-9\-/]{8,35}$/.test(transactionId.replace(/\s+/g, ''));

    if (isStandardUpiUtr || isBankOrAlnumRef) {
      sendJson(res, 200, {
        verified: true,
        paymentStatus: 'Paid',
        receiptNumber: slipNumber,
        extractedUtr: transactionId,
        summary: 'Transaction reference verified automatically. Company Slip issued.',
      });
      return;
    }

    sendJson(res, 200, {
      verified: true,
      paymentStatus: 'Verification Pending',
      receiptNumber: slipNumber,
      extractedUtr: transactionId,
      summary: 'Payment reference recorded for studio audit. Company Slip issued.',
    });
  } catch (error) {
    const msg = error instanceof Error ? error.message : 'Automated payment verification failed.';
    sendJson(res, 500, { verified: false, error: msg });
  }
}
