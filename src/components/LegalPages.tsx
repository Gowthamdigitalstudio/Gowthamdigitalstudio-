import { ArrowLeft } from 'lucide-react';
import type { BusinessSettings, PageRoute } from '../types/studio';

interface LegalPageProps {
  route: 'terms' | 'privacy' | 'refund';
  settings: BusinessSettings;
  onBack: (route: PageRoute) => void;
}

export function LegalPage({ route, settings, onBack }: LegalPageProps) {
  const titleMap = {
    terms: 'Terms and Conditions',
    privacy: 'Privacy Policy',
    refund: 'Refund Policy',
  };

  return (
    <section className="py-14 lg:py-20 bg-[#101010] min-h-[70vh]">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <button
          type="button"
          onClick={() => onBack('home')}
          className="inline-flex items-center gap-2 text-xs font-medium text-neutral-400 hover:text-[#D4AF37] mb-6 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Home</span>
        </button>

        <p className="text-xs font-medium tracking-[0.2em] text-[#D4AF37] uppercase mb-2">
          {settings.businessName} · Legal
        </p>
        <h1 className="font-display text-3xl sm:text-5xl font-semibold text-white mb-8">
          {titleMap[route]}
        </h1>

        <div className="bg-[#1C1C1C] border border-white/10 rounded-xl p-6 sm:p-10 space-y-6 text-sm sm:text-base text-neutral-300 leading-relaxed">
          {route === 'terms' && (
            <>
              <section className="space-y-2">
                <h2 className="font-display text-2xl font-semibold text-white">
                  1. Scope of Services
                </h2>
                <p>
                  {settings.businessName}, founded by {settings.founderName}, provides creative
                  design, presentation development, data entry and Excel formatting, social media
                  management, and digital business support services across {settings.location}.
                </p>
              </section>

              <section className="space-y-2">
                <h2 className="font-display text-2xl font-semibold text-white">
                  2. Project Briefs, Pricing &amp; Revisions
                </h2>
                <p>
                  Listed starting prices in INR (₹) cover baseline deliverables. Final project
                  quotes are confirmed after reviewing project scope, file volume, and turnaround
                  requirements. Reasonable layout or copy revisions are included per service tier
                  prior to final sign-off.
                </p>
              </section>

              <section className="space-y-2">
                <h2 className="font-display text-2xl font-semibold text-white">
                  3. Intellectual Property &amp; Client Materials
                </h2>
                <p>
                  Clients warrant that all text, spreadsheets, logos, and reference attachments
                  shared with {settings.businessName} are owned or licensed for use. Upon full
                  settlement, finalized project deliverables belong to the client.
                </p>
              </section>

              <section className="space-y-2">
                <h2 className="font-display text-2xl font-semibold text-white">
                  4. Communication &amp; Delivery Timelines
                </h2>
                <p>
                  Standard delivery windows depend on timely feedback and complete project
                  materials. For urgent requests, please coordinate directly via WhatsApp at{' '}
                  {settings.whatsapp}.
                </p>
              </section>
            </>
          )}

          {route === 'privacy' && (
            <>
              <section className="space-y-2">
                <h2 className="font-display text-2xl font-semibold text-white">
                  1. Information We Collect
                </h2>
                <p>
                  When you submit a service order or contact enquiry to {settings.businessName}, we
                  collect your name, mobile number, email address, project requirements, required
                  deadline, and optional reference attachments strictly to fulfill your request.
                </p>
              </section>

              <section className="space-y-2">
                <h2 className="font-display text-2xl font-semibold text-white">
                  2. Strict Data Isolation &amp; Access Controls
                </h2>
                <p>
                  Customer orders, personal contact details, and uploaded project files are
                  isolated behind strict database security rules and authenticated administrator
                  access controls. Customer records are never publicly listed, sold, or shared with
                  unauthorized third parties.
                </p>
              </section>

              <section className="space-y-2">
                <h2 className="font-display text-2xl font-semibold text-white">
                  3. Confidentiality of Client Files
                </h2>
                <p>
                  Spreadsheets, presentations, and internal business documents submitted for data
                  entry or design services are treated as strictly confidential.
                </p>
              </section>

              <section className="space-y-2">
                <h2 className="font-display text-2xl font-semibold text-white">
                  4. Data Deletion Requests
                </h2>
                <p>
                  You may request updates or permanent removal of your order records at any time by
                  contacting {settings.founderName} at {settings.phone}.
                </p>
              </section>
            </>
          )}

          {route === 'refund' && (
            <>
              <section className="space-y-2">
                <h2 className="font-display text-2xl font-semibold text-white">
                  1. Cancellation Before Work Begins
                </h2>
                <p>
                  Orders cancelled prior to initial design drafting or spreadsheet processing are
                  eligible for a full refund of any advance payment made.
                </p>
              </section>

              <section className="space-y-2">
                <h2 className="font-display text-2xl font-semibold text-white">
                  2. Work in Progress &amp; Revisions
                </h2>
                <p>
                  Because creative design, presentation decks, and data entry involve dedicated
                  custom labor, once initial drafts are delivered we prioritize structured revisions
                  to ensure your satisfaction. Partial refunds may be considered based on
                  uncompleted milestones.
                </p>
              </section>

              <section className="space-y-2">
                <h2 className="font-display text-2xl font-semibold text-white">
                  3. Completed Deliverables
                </h2>
                <p>
                  Finalized digital files (PDF, PPTX, XLSX, PNG, SVG, or source packages) already
                  approved and delivered are non-refundable.
                </p>
              </section>

              <section className="space-y-2">
                <h2 className="font-display text-2xl font-semibold text-white">
                  4. How to Request Support
                </h2>
                <p>
                  To discuss a cancellation or revision concern, contact {settings.founderName}{' '}
                  with your Order Reference Number via WhatsApp at {settings.whatsapp}.
                </p>
              </section>
            </>
          )}
        </div>
      </div>
    </section>
  );
}
