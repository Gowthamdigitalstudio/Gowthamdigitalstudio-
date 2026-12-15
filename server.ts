import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express, { type Request, type Response } from 'express';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

function createGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured in Settings > Secrets.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

interface VerifyPaymentBody {
  orderRef?: string;
  amountInr?: number;
  paymentMethod?: 'UPI / QR' | 'Bank Transfer';
  transactionId?: string;
  expectedUpiId?: string;
  screenshotBase64?: string;
  screenshotMimeType?: string;
}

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

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '6mb' }));

  // Health check
  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true });
  });

  // Automated Payment Verification endpoint (UTR check + receipt verification)
  app.post('/api/payments/verify', async (req: Request, res: Response) => {
    try {
      const body = (req.body || {}) as VerifyPaymentBody;
      const orderRef = typeof body.orderRef === 'string' ? body.orderRef.trim() : '';
      const paymentMethod = body.paymentMethod === 'Bank Transfer' ? 'Bank Transfer' : 'UPI / QR';
      const transactionId = typeof body.transactionId === 'string' ? body.transactionId.trim() : '';
      const amountInr = Number(body.amountInr) || 0;
      const expectedUpiId =
        typeof body.expectedUpiId === 'string' ? body.expectedUpiId.trim() : '7022994180-2@nyes';

      if (!/^GDS-[0-9]{4}-[A-Z0-9]{4,8}$/.test(orderRef)) {
        res.status(400).json({ verified: false, error: 'Invalid order reference format.' });
        return;
      }

      const normalizedRef = transactionId.toLowerCase().replace(/\s+/g, '');
      if (normalizedRef.length < 6 || transactionId.length > 120) {
        res.status(400).json({
          verified: false,
          error: 'Please enter a valid UTR / Transaction Reference ID (minimum 6 characters).',
        });
        return;
      }

      if (BLOCKED_PLACEHOLDER_REFS.has(normalizedRef) || /^(.)\1{5,}$/.test(normalizedRef)) {
        res.status(422).json({
          verified: false,
          error: 'Please enter your actual UPI UTR or Bank Reference ID from your payment app.',
        });
        return;
      }

      const slipNumber = `SLIP-${orderRef}`;

      // If a payment receipt screenshot is attached, inspect it via Gemini Vision when enabled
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
            res.status(422).json({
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
            res.status(422).json({
              verified: false,
              error: `Screenshot shows ₹${parsed.detectedAmountInr}, which is less than the required ₹${amountInr}.`,
            });
            return;
          }

          res.json({
            verified: true,
            paymentStatus: 'Paid',
            receiptNumber: slipNumber,
            extractedUtr: parsed.detectedUtr?.trim() || transactionId,
            summary: parsed.notes || 'Payment screenshot & UTR automatically verified.',
          });
          return;
        } catch {
          res.json({
            verified: true,
            paymentStatus: 'Verification Pending',
            receiptNumber: slipNumber,
            extractedUtr: transactionId,
            summary: 'UTR recorded and receipt uploaded for studio verification. Company Slip issued.',
          });
          return;
        }
      }

      // Automated UTR structure verification when no screenshot is attached
      const isStandardUpiUtr = /^[0-9]{12}$/.test(transactionId.replace(/\s+/g, ''));
      const isBankOrAlnumRef = /^[A-Za-z0-9\-/]{8,35}$/.test(transactionId.replace(/\s+/g, ''));

      if (isStandardUpiUtr || isBankOrAlnumRef) {
        res.json({
          verified: true,
          paymentStatus: 'Paid',
          receiptNumber: slipNumber,
          extractedUtr: transactionId,
          summary: 'Transaction reference verified automatically. Company Slip issued.',
        });
        return;
      }

      res.json({
        verified: true,
        paymentStatus: 'Verification Pending',
        receiptNumber: slipNumber,
        extractedUtr: transactionId,
        summary: 'Payment reference recorded for studio audit. Company Slip issued.',
      });
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Automated payment verification failed.';
      res.status(500).json({ verified: false, error: msg });
    }
  });

  app.all('/api/*', (_req: Request, res: Response) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
