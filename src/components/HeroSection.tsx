import { ArrowRight, MessageCircle, PhoneCall } from 'lucide-react';
import { motion } from 'motion/react';
import { HERO_IMAGE_URL } from '../data/seedDefaults';
import { formatWhatsAppUrl } from '../lib/studioApi';
import type { BusinessSettings } from '../types/studio';
import { StudioImage } from './StudioImage';

interface HeroSectionProps {
  settings: BusinessSettings;
  onExploreServices: () => void;
  onContactUs: () => void;
}

export function HeroSection({
  settings,
  onExploreServices,
  onContactUs,
}: HeroSectionProps) {
  const whatsappHref = formatWhatsAppUrl(
    settings.whatsapp,
    `Hello ${settings.founderName}, I would like to discuss a digital project with ${settings.businessName}.`,
  );

  return (
    <section className="relative overflow-hidden bg-[#101010] border-b border-white/10">
      {/* Subtle compositor-only gold ambient background */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        <div
          className="animate-gold-ambient absolute -top-32 -right-24 w-[520px] h-[520px] rounded-full blur-3xl"
          style={{
            background:
              'radial-gradient(circle, rgba(212,175,55,0.22) 0%, rgba(212,175,55,0.04) 55%, transparent 75%)',
          }}
        />
        <div
          className="absolute bottom-0 left-0 w-[420px] h-[420px] rounded-full blur-3xl opacity-30"
          style={{
            background:
              'radial-gradient(circle, rgba(212,175,55,0.14) 0%, transparent 70%)',
          }}
        />
        <div
          className="absolute inset-0 opacity-[0.04]"
          style={{
            backgroundImage:
              'linear-gradient(to right, #D4AF37 1px, transparent 1px), linear-gradient(to bottom, #D4AF37 1px, transparent 1px)',
            backgroundSize: '64px 64px',
          }}
        />
      </div>

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-14 pb-16 lg:pt-20 lg:pb-24">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
          {/* Left Typography Column */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-6 flex flex-col justify-center"
          >
            <p className="text-xs sm:text-sm font-medium tracking-[0.2em] text-[#D4AF37] uppercase mb-4">
              {settings.businessName} · {settings.location}
            </p>

            <h1 className="font-display text-[clamp(2.35rem,4.5vw,3.9rem)] font-semibold leading-[1.08] tracking-tight text-white mb-6 max-w-2xl">
              Transforming Ideas Into Digital Excellence.
            </h1>

            <p className="text-base sm:text-lg text-neutral-300 leading-relaxed max-w-xl mb-9">
              Your trusted partner for creative design, digital solutions and business growth.
            </p>

            <div className="flex flex-wrap items-center gap-3.5">
              <button
                type="button"
                onClick={onExploreServices}
                className="inline-flex items-center justify-center gap-2 px-6 py-3.5 bg-[#D4AF37] text-[#101010] font-semibold text-sm rounded-lg hover:bg-[#E5C76B] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
              >
                <span>Explore Services</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={onContactUs}
                className="inline-flex items-center justify-center gap-2 px-6 py-3.5 bg-[#1C1C1C] text-white border border-white/15 font-medium text-sm rounded-lg hover:border-[#D4AF37]/60 hover:text-[#D4AF37] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37]"
              >
                <PhoneCall className="w-4 h-4" />
                <span>Contact Us</span>
              </button>

              <a
                href={whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 px-5 py-3.5 border border-[#D4AF37]/40 text-[#D4AF37] font-medium text-sm rounded-lg hover:bg-[#D4AF37]/10 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37]"
              >
                <MessageCircle className="w-4 h-4" />
                <span>WhatsApp Now</span>
              </a>
            </div>
          </motion.div>

          {/* Right Bespoke Studio Visual */}
          <motion.div
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-6 flex"
          >
            <div className="relative w-full min-h-[280px] sm:min-h-[360px] lg:min-h-[420px] rounded-xl overflow-hidden border border-white/10 bg-[#1C1C1C]">
              <StudioImage
                src={HERO_IMAGE_URL}
                alt="GOWTHAM DIGITAL STUDIOS workspace featuring dark architectural studio aesthetics"
                titleFallback={settings.businessName}
                className="w-full h-full object-cover"
              />
              <div
                className="absolute inset-0 bg-gradient-to-t from-[#101010]/85 via-[#101010]/20 to-transparent"
                aria-hidden="true"
              />
              <div className="absolute bottom-5 left-5 right-5 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-xs text-[#D4AF37] font-medium">
                    Founded by {settings.founderName}
                  </p>
                  <p className="text-sm font-semibold text-white">
                    Creative Design · Presentations · Business Support
                  </p>
                </div>
                <span className="font-mono-data text-xs text-neutral-300">
                  {settings.phone}
                </span>
              </div>
            </div>
          </motion.div>
        </div>

        {/* Full-width 4-column proof strip directly below hero split */}
        <div className="mt-12 pt-8 border-t border-white/10 grid grid-cols-2 lg:grid-cols-4 gap-6 sm:gap-8">
          <div>
            <p className="font-display text-2xl sm:text-3xl font-semibold text-[#D4AF37] tabular-nums">
              ₹50
            </p>
            <p className="text-xs sm:text-sm text-neutral-300 mt-1">
              Transparent starting rate
            </p>
          </div>
          <div>
            <p className="font-display text-2xl sm:text-3xl font-semibold text-white tabular-nums">
              6 Core Suites
            </p>
            <p className="text-xs sm:text-sm text-neutral-300 mt-1">
              Design, decks, data &amp; social
            </p>
          </div>
          <div>
            <p className="font-display text-2xl sm:text-3xl font-semibold text-white tabular-nums">
              24–48 Hrs
            </p>
            <p className="text-xs sm:text-sm text-neutral-300 mt-1">
              Standard turnaround window
            </p>
          </div>
          <div>
            <p className="font-display text-2xl sm:text-3xl font-semibold text-white">
              Direct Studio
            </p>
            <p className="text-xs sm:text-sm text-neutral-300 mt-1">
              WhatsApp &amp; dedicated founder care
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
