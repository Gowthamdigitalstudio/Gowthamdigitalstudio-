import { CheckCircle2, Download, Printer, ShieldCheck } from 'lucide-react';
import type { BusinessSettings, PaymentMethod, PaymentStatus } from '../types/studio';

export interface CompanySlipData {
  orderRef: string;
  slipNumber: string;
  customerName: string;
  mobile: string;
  email: string;
  serviceTitle: string;
  amountInr: number;
  deadline: string;
  paymentMethod: PaymentMethod | 'Pay Later / WhatsApp';
  paymentStatus: PaymentStatus;
  paymentReference: string;
  issuedAt: string;
  verificationSummary?: string;
}

interface CompanySlipProps {
  slip: CompanySlipData;
  settings: BusinessSettings;
  upiId?: string;
}

function downloadCompanySlipPng(
  slip: CompanySlipData,
  settings: BusinessSettings,
  upiId: string,
): void {
  const canvas = document.createElement('canvas');
  canvas.width = 1100;
  canvas.height = 1360;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // Clean crisp paper card on dark border
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Obsidian header
  ctx.fillStyle = '#101010';
  ctx.fillRect(0, 0, canvas.width, 230);

  // Gold accent strip
  ctx.fillStyle = '#D4AF37';
  ctx.fillRect(0, 230, canvas.width, 8);

  // Header brand
  ctx.fillStyle = '#D4AF37';
  ctx.font = '600 20px sans-serif';
  ctx.fillText('OFFICIAL STUDIO ORDER & PAYMENT SLIP', 64, 72);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 42px Georgia, serif';
  ctx.fillText(settings.businessName, 64, 130);

  ctx.fillStyle = '#D4D4D4';
  ctx.font = '400 20px sans-serif';
  ctx.fillText(
    `Founder: ${settings.founderName}  |  ${settings.phone}  |  ${settings.location}`,
    64,
    176,
  );

  // Slip badge right
  ctx.fillStyle = '#1C1C1C';
  ctx.fillRect(760, 56, 276, 118);
  ctx.strokeStyle = '#D4AF37';
  ctx.lineWidth = 2;
  ctx.strokeRect(760, 56, 276, 118);

  ctx.fillStyle = '#D4AF37';
  ctx.font = '600 16px monospace';
  ctx.fillText('SLIP NUMBER', 782, 92);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 21px monospace';
  ctx.fillText(slip.slipNumber, 782, 126);
  ctx.fillStyle = '#A3A3A3';
  ctx.font = '400 15px sans-serif';
  ctx.fillText(slip.issuedAt, 782, 156);

  // Status Stamp
  const isPaid = slip.paymentStatus === 'Paid';
  ctx.fillStyle = isPaid ? '#065F46' : '#92400E';
  ctx.fillRect(64, 280, 320, 48);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 18px sans-serif';
  ctx.fillText(
    isPaid ? 'PAYMENT STATUS: PAID' : `STATUS: ${slip.paymentStatus.toUpperCase()}`,
    84,
    311,
  );

  // Customer & Order Grid
  ctx.fillStyle = '#525252';
  ctx.font = '600 16px sans-serif';
  ctx.fillText('BILLED TO (CUSTOMER)', 64, 382);
  ctx.fillText('ORDER & PAYMENT REFERENCE', 580, 382);

  ctx.fillStyle = '#101010';
  ctx.font = '700 24px sans-serif';
  ctx.fillText(slip.customerName, 64, 420);
  ctx.font = '400 20px sans-serif';
  ctx.fillText(`Mobile: ${slip.mobile}`, 64, 456);
  ctx.fillText(`Email: ${slip.email}`, 64, 490);
  ctx.fillText(`Target Deadline: ${slip.deadline}`, 64, 524);

  ctx.font = '700 22px monospace';
  ctx.fillText(`Order Ref: ${slip.orderRef}`, 580, 420);
  ctx.font = '400 20px sans-serif';
  ctx.fillText(`Method: ${slip.paymentMethod}`, 580, 456);
  ctx.fillText(`UTR / Ref: ${slip.paymentReference || 'N/A'}`, 580, 490);
  if (upiId) {
    ctx.fillText(`Studio UPI: ${upiId}`, 580, 524);
  }

  // Divider
  ctx.strokeStyle = '#E5E5E5';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(64, 575);
  ctx.lineTo(1036, 575);
  ctx.stroke();

  // Table Header
  ctx.fillStyle = '#F5F5F5';
  ctx.fillRect(64, 605, 972, 58);
  ctx.fillStyle = '#101010';
  ctx.font = '700 18px sans-serif';
  ctx.fillText('SERVICE DESCRIPTION', 88, 641);
  ctx.fillText('QTY', 680, 641);
  ctx.fillText('AMOUNT (INR)', 850, 641);

  // Item Row
  ctx.fillStyle = '#101010';
  ctx.font = '600 22px sans-serif';
  ctx.fillText(slip.serviceTitle, 88, 720);
  ctx.font = '400 18px sans-serif';
  ctx.fillStyle = '#525252';
  ctx.fillText('Prepaid Digital Studio Service Order (Zero COD)', 88, 754);

  ctx.fillStyle = '#101010';
  ctx.font = '600 22px sans-serif';
  ctx.fillText('1', 690, 720);
  ctx.fillText(`Rs. ${slip.amountInr.toLocaleString('en-IN')}.00`, 850, 720);

  // Totals Box
  ctx.strokeStyle = '#E5E5E5';
  ctx.beginPath();
  ctx.moveTo(64, 800);
  ctx.lineTo(1036, 800);
  ctx.stroke();

  ctx.fillStyle = '#525252';
  ctx.font = '400 20px sans-serif';
  ctx.fillText('Subtotal', 680, 854);
  ctx.fillText(`Rs. ${slip.amountInr.toLocaleString('en-IN')}.00`, 850, 854);

  ctx.fillText('Convenience / Platform Fee', 600, 892);
  ctx.fillText('Rs. 0.00', 850, 892);

  ctx.fillStyle = '#101010';
  ctx.fillRect(580, 924, 456, 68);
  ctx.fillStyle = '#D4AF37';
  ctx.font = '700 22px sans-serif';
  ctx.fillText('TOTAL PAID', 610, 966);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 26px monospace';
  ctx.fillText(`INR ${slip.amountInr.toLocaleString('en-IN')}.00`, 830, 966);

  // Verification note & Authorized Signature
  if (slip.verificationSummary) {
    ctx.fillStyle = '#404040';
    ctx.font = '400 18px sans-serif';
    ctx.fillText(`Verification: ${slip.verificationSummary.slice(0, 78)}`, 64, 1080);
  }

  ctx.strokeStyle = '#101010';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(720, 1180);
  ctx.lineTo(1010, 1180);
  ctx.stroke();

  ctx.fillStyle = '#101010';
  ctx.font = '700 20px sans-serif';
  ctx.fillText(settings.founderName, 720, 1214);
  ctx.fillStyle = '#525252';
  ctx.font = '400 17px sans-serif';
  ctx.fillText(`Authorized Signatory · ${settings.businessName}`, 720, 1244);

  // Footer
  ctx.fillStyle = '#F5F5F5';
  ctx.fillRect(0, 1292, canvas.width, 68);
  ctx.fillStyle = '#525252';
  ctx.font = '400 17px sans-serif';
  ctx.fillText(
    `Thank you for choosing ${settings.businessName}. Support & WhatsApp: ${settings.whatsapp}`,
    64,
    1333,
  );

  const link = document.createElement('a');
  link.download = `${slip.slipNumber}.png`;
  link.href = canvas.toDataURL('image/png');
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

export function CompanySlip({ slip, settings, upiId = '7022994180-2@nyes' }: CompanySlipProps) {
  const isPaid = slip.paymentStatus === 'Paid';

  return (
    <div className="space-y-4">
      <div
        id="company-slip-printable"
        className="bg-white text-[#101010] rounded-xl overflow-hidden border-2 border-[#D4AF37] shadow-xl"
      >
        {/* Slip Obsidian Header */}
        <div className="bg-[#101010] text-white px-5 sm:px-6 py-5 border-b-4 border-[#D4AF37] flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-[11px] font-semibold tracking-[0.2em] text-[#D4AF37] uppercase">
              Official Studio Company Slip
            </p>
            <h3 className="font-display text-2xl sm:text-3xl font-bold text-white mt-0.5">
              {settings.businessName}
            </h3>
            <p className="text-xs text-neutral-300 mt-1">
              Founder: {settings.founderName} · {settings.phone} · {settings.location}
            </p>
          </div>
          <div className="bg-[#1C1C1C] border border-[#D4AF37]/60 rounded-lg px-3.5 py-2.5 text-right">
            <p className="text-[10px] uppercase tracking-widest text-[#D4AF37]">Slip No.</p>
            <p className="font-mono-data text-xs font-bold text-white mt-0.5">
              {slip.slipNumber}
            </p>
            <p className="text-[11px] text-neutral-400 mt-0.5">{slip.issuedAt}</p>
          </div>
        </div>

        {/* Slip Body */}
        <div className="p-5 sm:p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div
              className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-md text-xs font-bold tracking-wide uppercase ${
                isPaid
                  ? 'bg-emerald-100 text-emerald-900 border border-emerald-300'
                  : 'bg-amber-100 text-amber-900 border border-amber-300'
              }`}
            >
              {isPaid ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-700" />
              ) : (
                <ShieldCheck className="w-4 h-4 text-amber-700" />
              )}
              <span>
                {isPaid ? 'Payment Confirmed · Paid' : `Status: ${slip.paymentStatus}`}
              </span>
            </div>
            <span className="font-mono-data text-xs font-semibold text-neutral-600">
              Order Ref: {slip.orderRef}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs bg-neutral-50 border border-neutral-200 rounded-lg p-4">
            <div className="space-y-1">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-neutral-500">
                Customer Details
              </p>
              <p className="text-sm font-bold text-[#101010]">{slip.customerName}</p>
              <p className="font-mono-data text-neutral-700">{slip.mobile}</p>
              <p className="text-neutral-700 break-all">{slip.email}</p>
              <p className="text-neutral-600">Deadline: {slip.deadline}</p>
            </div>
            <div className="space-y-1">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-neutral-500">
                Payment Details
              </p>
              <p className="text-sm font-semibold text-[#101010]">{slip.paymentMethod}</p>
              <p className="font-mono-data text-neutral-700 break-all">
                UTR / Ref: {slip.paymentReference || 'Recorded'}
              </p>
              {upiId && <p className="font-mono-data text-neutral-600">Payee UPI: {upiId}</p>}
              <p className="text-neutral-600">Prepaid Online Order (No COD)</p>
            </div>
          </div>

          {/* Itemized Table */}
          <div className="border border-neutral-200 rounded-lg overflow-hidden">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-neutral-100 text-neutral-700 border-b border-neutral-200">
                  <th className="py-2.5 px-3.5 font-semibold">Service</th>
                  <th className="py-2.5 px-3.5 font-semibold text-right">Amount</th>
                </tr>
              </thead>
              <tbody>
                <tr className="border-b border-neutral-200">
                  <td className="py-3 px-3.5">
                    <p className="font-semibold text-[#101010] text-sm">{slip.serviceTitle}</p>
                    <p className="text-neutral-500">Digital Studio Deliverable</p>
                  </td>
                  <td className="py-3 px-3.5 text-right font-mono-data font-semibold text-[#101010]">
                    ₹{slip.amountInr.toLocaleString('en-IN')}.00
                  </td>
                </tr>
                <tr className="bg-[#101010] text-white">
                  <td className="py-3 px-3.5 font-bold text-[#D4AF37]">Total Amount Paid (INR)</td>
                  <td className="py-3 px-3.5 text-right font-mono-data text-sm font-bold text-white">
                    ₹{slip.amountInr.toLocaleString('en-IN')}.00
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          {slip.verificationSummary && (
            <p className="text-[11px] text-neutral-600 bg-neutral-50 border border-neutral-200 rounded px-3 py-2">
              {slip.verificationSummary}
            </p>
          )}

          <div className="pt-3 border-t border-neutral-200 flex flex-wrap items-end justify-between gap-4 text-[11px] text-neutral-600">
            <div>
              <p className="font-semibold text-[#101010]">Support &amp; Order Updates</p>
              <p>WhatsApp / Call: {settings.whatsapp}</p>
            </div>
            <div className="text-right">
              <p className="font-semibold text-[#101010]">{settings.founderName}</p>
              <p>Authorized Signatory · {settings.businessName}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="flex flex-wrap items-center gap-3 print:hidden">
        <button
          type="button"
          onClick={() => downloadCompanySlipPng(slip, settings, upiId)}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-[#D4AF37] text-[#101010] font-semibold text-xs rounded-lg hover:bg-[#E5C76B] transition-colors cursor-pointer"
        >
          <Download className="w-4 h-4" />
          <span>Download Company Slip (.PNG)</span>
        </button>

        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-[#101010] border border-white/15 text-white font-medium text-xs rounded-lg hover:border-[#D4AF37] transition-colors cursor-pointer"
        >
          <Printer className="w-4 h-4 text-[#D4AF37]" />
          <span>Print / Save PDF</span>
        </button>
      </div>
    </div>
  );
}
