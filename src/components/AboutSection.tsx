import { Award, Compass, ShieldCheck } from 'lucide-react';
import { HERO_IMAGE_URL } from '../data/seedDefaults';
import type { BusinessSettings } from '../types/studio';
import { StudioImage } from './StudioImage';

interface AboutSectionProps {
  settings: BusinessSettings;
  onContact: () => void;
}

export function AboutSection({ settings, onContact }: AboutSectionProps) {
  return (
    <section id="about" className="py-16 lg:py-24 bg-[#101010]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
          <div className="lg:col-span-5 flex">
            <div className="relative w-full min-h-[280px] rounded-xl overflow-hidden border border-white/10 bg-[#1C1C1C]">
              <StudioImage
                src={HERO_IMAGE_URL}
                alt="GOWTHAM DIGITAL STUDIOS workspace"
                titleFallback={settings.businessName}
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#101010]/85 via-transparent to-transparent" />
              <div className="absolute bottom-6 left-6 right-6">
                <p className="text-xs tracking-widest uppercase text-[#D4AF37] mb-1">
                  Founder &amp; Creative Lead
                </p>
                <p className="font-display text-2xl font-semibold text-white">
                  {settings.founderName}
                </p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7 flex flex-col justify-center">
            <p className="text-xs font-medium tracking-[0.2em] text-[#D4AF37] uppercase mb-3">
              Who We Are
            </p>
            <h2 className="font-display text-3xl sm:text-4xl lg:text-5xl font-semibold text-white leading-tight mb-6">
              About {settings.businessName}
            </h2>

            <p className="text-base sm:text-lg text-neutral-300 leading-relaxed mb-6">
              GOWTHAM DIGITAL STUDIOS is a creative digital services business founded by{' '}
              {settings.founderName}. We help students, creators, entrepreneurs and businesses
              with professional digital solutions, graphic design and business support.
            </p>

            <div className="p-6 rounded-xl bg-[#1C1C1C] border border-[#D4AF37]/30 mb-8">
              <p className="text-xs font-medium tracking-widest uppercase text-[#D4AF37] mb-2">
                Our Mission
              </p>
              <p className="font-display text-2xl text-white leading-snug">
                &ldquo;To deliver creative, reliable and affordable digital services.&rdquo;
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 pt-4 border-t border-white/10">
              <div>
                <Compass className="w-5 h-5 text-[#D4AF37] mb-2.5" />
                <h3 className="text-sm font-semibold text-white mb-1">Creative Clarity</h3>
                <p className="text-xs text-neutral-400 leading-relaxed">
                  Clean visual structure crafted for real-world audiences.
                </p>
              </div>
              <div>
                <ShieldCheck className="w-5 h-5 text-[#D4AF37] mb-2.5" />
                <h3 className="text-sm font-semibold text-white mb-1">Reliable Delivery</h3>
                <p className="text-xs text-neutral-400 leading-relaxed">
                  On-schedule turnarounds with transparent INR pricing.
                </p>
              </div>
              <div>
                <Award className="w-5 h-5 text-[#D4AF37] mb-2.5" />
                <h3 className="text-sm font-semibold text-white mb-1">Accessible Value</h3>
                <p className="text-xs text-neutral-400 leading-relaxed">
                  Tailored packages starting at ₹50 for every stage of growth.
                </p>
              </div>
            </div>

            <div className="mt-8">
              <button
                type="button"
                onClick={onContact}
                className="px-6 py-3 bg-[#1C1C1C] border border-[#D4AF37]/50 text-[#D4AF37] text-sm font-medium rounded-lg hover:bg-[#D4AF37] hover:text-[#101010] transition-colors cursor-pointer"
              >
                Connect with {settings.founderName}
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
