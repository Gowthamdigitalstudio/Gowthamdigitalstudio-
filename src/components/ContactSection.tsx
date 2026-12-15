import {
  CheckCircle2,
  ExternalLink,
  Loader2,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  User,
} from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { createEnquiry, formatWhatsAppUrl } from '../lib/studioApi';
import { VALIDATION_LIMITS, type BusinessSettings } from '../types/studio';

interface ContactSectionProps {
  settings: BusinessSettings;
}

export function ContactSection({ settings }: ContactSectionProps) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  const hasEmail = settings.email.trim().length > 0;
  const whatsappUrl = formatWhatsAppUrl(
    settings.whatsapp,
    `Hello ${settings.founderName}, I am reaching out from the ${settings.businessName} website.`,
  );

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSubmitted(false);

    if (
      name.trim().length < VALIDATION_LIMITS.NAME_MIN ||
      name.trim().length > VALIDATION_LIMITS.NAME_MAX
    ) {
      setErrorMsg('Please enter your full name.');
      return;
    }
    if (!VALIDATION_LIMITS.EMAIL_REGEX.test(email.trim())) {
      setErrorMsg('Please enter a valid email address.');
      return;
    }
    if (phone.trim() && !VALIDATION_LIMITS.MOBILE_REGEX.test(phone.trim())) {
      setErrorMsg('Please enter a valid phone number or leave it blank.');
      return;
    }
    if (subject.trim().length < VALIDATION_LIMITS.SUBJECT_MIN) {
      setErrorMsg('Please enter a brief subject.');
      return;
    }
    if (message.trim().length < VALIDATION_LIMITS.ENQUIRY_MESSAGE_MIN) {
      setErrorMsg('Please enter at least 10 characters in your message.');
      return;
    }

    setSubmitting(true);
    try {
      await createEnquiry({
        name,
        email,
        phone,
        subject,
        message,
      });
      setSubmitted(true);
      setName('');
      setEmail('');
      setPhone('');
      setSubject('');
      setMessage('');
    } catch {
      setErrorMsg('Unable to send your enquiry right now. Please try WhatsApp or try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section id="contact" className="py-16 lg:py-24 bg-[#141414] border-t border-white/10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl mb-12">
          <p className="text-xs font-medium tracking-[0.2em] text-[#D4AF37] uppercase mb-3">
            Direct Studio Line
          </p>
          <h2 className="font-display text-3xl sm:text-4xl lg:text-5xl font-semibold text-white leading-tight mb-4">
            Contact {settings.businessName}
          </h2>
          <p className="text-sm sm:text-base text-neutral-300 leading-relaxed">
            Have a custom brief, bulk spreadsheet requirement, or retainer inquiry? Reach out
            directly via WhatsApp, phone, or the studio enquiry form.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Contact Information Panel */}
          <div className="lg:col-span-5 bg-[#1C1C1C] border border-white/10 rounded-xl p-6 sm:p-8 space-y-6">
            <div className="space-y-4">
              <div className="flex items-start gap-3.5">
                <User className="w-5 h-5 text-[#D4AF37] shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs text-neutral-400">Founder</p>
                  <p className="text-sm font-semibold text-white">{settings.founderName}</p>
                </div>
              </div>

              <div className="flex items-start gap-3.5">
                <Phone className="w-5 h-5 text-[#D4AF37] shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs text-neutral-400">Phone</p>
                  <a
                    href={`tel:${settings.phone.replace(/\s+/g, '')}`}
                    className="font-mono-data text-sm text-white hover:text-[#D4AF37] transition-colors"
                  >
                    {settings.phone}
                  </a>
                </div>
              </div>

              <div className="flex items-start gap-3.5">
                <MessageCircle className="w-5 h-5 text-[#D4AF37] shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs text-neutral-400">WhatsApp</p>
                  <a
                    href={whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-mono-data text-sm text-white hover:text-[#D4AF37] transition-colors"
                  >
                    {settings.whatsapp}
                  </a>
                </div>
              </div>

              <div className="flex items-start gap-3.5">
                <Mail className="w-5 h-5 text-[#D4AF37] shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs text-neutral-400">Email</p>
                  {hasEmail ? (
                    <a
                      href={`mailto:${settings.email}`}
                      className="text-sm text-white hover:text-[#D4AF37] transition-colors break-all"
                    >
                      {settings.email}
                    </a>
                  ) : (
                    <p className="text-sm text-neutral-400">
                      Editable in Admin Dashboard (use WhatsApp or Contact Form below)
                    </p>
                  )}
                </div>
              </div>

              <div className="flex items-start gap-3.5">
                <MapPin className="w-5 h-5 text-[#D4AF37] shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs text-neutral-400">Location</p>
                  <p className="text-sm text-white">{settings.location}</p>
                </div>
              </div>
            </div>

            <div className="pt-5 border-t border-white/10 flex flex-wrap gap-3">
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 min-w-[160px] inline-flex items-center justify-center gap-2 px-4 py-3 bg-[#D4AF37] text-[#101010] font-semibold text-sm rounded-lg hover:bg-[#E5C76B] transition-colors"
              >
                <MessageCircle className="w-4 h-4" />
                <span>WhatsApp Button</span>
              </a>

              {hasEmail ? (
                <a
                  href={`mailto:${settings.email}`}
                  className="flex-1 min-w-[140px] inline-flex items-center justify-center gap-2 px-4 py-3 bg-[#101010] border border-white/15 text-white text-sm font-medium rounded-lg hover:border-[#D4AF37] hover:text-[#D4AF37] transition-colors"
                >
                  <Mail className="w-4 h-4" />
                  <span>Email Us</span>
                </a>
              ) : (
                <a
                  href={`tel:${settings.phone.replace(/\s+/g, '')}`}
                  className="flex-1 min-w-[140px] inline-flex items-center justify-center gap-2 px-4 py-3 bg-[#101010] border border-white/15 text-white text-sm font-medium rounded-lg hover:border-[#D4AF37] hover:text-[#D4AF37] transition-colors"
                >
                  <Phone className="w-4 h-4" />
                  <span>Call Studio</span>
                </a>
              )}
            </div>

            <div className="pt-5 border-t border-white/10">
              <p className="text-xs text-neutral-400 mb-3">Social Media</p>
              <div className="flex flex-wrap items-center gap-4 text-xs font-medium">
                {settings.instagramUrl && (
                  <a
                    href={settings.instagramUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-neutral-200 hover:text-[#D4AF37] transition-colors"
                  >
                    <span>Instagram</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )}
                {settings.linkedinUrl && (
                  <a
                    href={settings.linkedinUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-neutral-200 hover:text-[#D4AF37] transition-colors"
                  >
                    <span>LinkedIn</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )}
                {settings.behanceUrl && (
                  <a
                    href={settings.behanceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-neutral-200 hover:text-[#D4AF37] transition-colors"
                  >
                    <span>Behance</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )}
              </div>
            </div>
          </div>

          {/* Contact Enquiry Form */}
          <div className="lg:col-span-7 bg-[#1C1C1C] border border-white/10 rounded-xl p-6 sm:p-8">
            <h3 className="font-display text-2xl font-semibold text-white mb-2">
              Send an Enquiry
            </h3>
            <p className="text-xs text-neutral-400 mb-6">
              Share your requirements and our team will respond promptly.
            </p>

            {submitted && (
              <div
                role="status"
                className="mb-6 p-4 rounded-lg bg-emerald-500/10 border border-emerald-500/40 flex items-start gap-3"
              >
                <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-medium text-white">Enquiry Received</p>
                  <p className="text-xs text-neutral-300 mt-0.5">
                    Thank you for contacting {settings.businessName}. We have logged your message
                    and will follow up shortly.
                  </p>
                </div>
              </div>
            )}

            {errorMsg && (
              <div
                role="alert"
                className="mb-6 p-4 rounded-lg bg-red-500/10 border border-red-500/40 text-sm text-red-200"
              >
                {errorMsg}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="enq-name"
                    className="block text-xs font-medium text-neutral-300 mb-1.5"
                  >
                    Your Name *
                  </label>
                  <input
                    id="enq-name"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Full name"
                    className="w-full px-3.5 py-2.5 bg-[#101010] border border-white/15 rounded-lg text-sm text-white placeholder-neutral-500 focus:outline-none focus:border-[#D4AF37]"
                  />
                </div>
                <div>
                  <label
                    htmlFor="enq-email"
                    className="block text-xs font-medium text-neutral-300 mb-1.5"
                  >
                    Email Address *
                  </label>
                  <input
                    id="enq-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full px-3.5 py-2.5 bg-[#101010] border border-white/15 rounded-lg text-sm text-white placeholder-neutral-500 focus:outline-none focus:border-[#D4AF37]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="enq-phone"
                    className="block text-xs font-medium text-neutral-300 mb-1.5"
                  >
                    Phone / WhatsApp (Optional)
                  </label>
                  <input
                    id="enq-phone"
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+91 98765 43210"
                    className="w-full px-3.5 py-2.5 bg-[#101010] border border-white/15 rounded-lg text-sm text-white placeholder-neutral-500 focus:outline-none focus:border-[#D4AF37]"
                  />
                </div>
                <div>
                  <label
                    htmlFor="enq-subject"
                    className="block text-xs font-medium text-neutral-300 mb-1.5"
                  >
                    Subject *
                  </label>
                  <input
                    id="enq-subject"
                    type="text"
                    required
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    placeholder="Project enquiry or custom quote"
                    className="w-full px-3.5 py-2.5 bg-[#101010] border border-white/15 rounded-lg text-sm text-white placeholder-neutral-500 focus:outline-none focus:border-[#D4AF37]"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="enq-message"
                  className="block text-xs font-medium text-neutral-300 mb-1.5"
                >
                  Message *
                </label>
                <textarea
                  id="enq-message"
                  rows={4}
                  required
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Tell us about your timeline and requirements..."
                  className="w-full px-3.5 py-2.5 bg-[#101010] border border-white/15 rounded-lg text-sm text-white placeholder-neutral-500 focus:outline-none focus:border-[#D4AF37]"
                />
              </div>

              <div className="pt-2 flex justify-end">
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-[#D4AF37] text-[#101010] font-semibold text-sm rounded-lg hover:bg-[#E5C76B] disabled:opacity-60 transition-colors cursor-pointer"
                >
                  {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>{submitting ? 'Sending...' : 'Send Enquiry'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </section>
  );
}
