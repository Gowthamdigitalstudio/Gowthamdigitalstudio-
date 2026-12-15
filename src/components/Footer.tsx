import { Lock, Mail } from 'lucide-react';
import {
  buildDefaultInviteSubject,
  buildMailtoShareUrl,
  getDefaultShareWebsiteUrl,
} from '../lib/gmailMailer';
import type { BusinessSettings, PageRoute } from '../types/studio';

interface FooterProps {
  settings: BusinessSettings;
  onNavigate: (route: PageRoute) => void;
}

export function Footer({ settings, onNavigate }: FooterProps) {
  const year = new Date().getFullYear();
  const shareUrl = getDefaultShareWebsiteUrl();
  const quickMailHref = buildMailtoShareUrl(
    [],
    buildDefaultInviteSubject(settings),
    `Hi,\n\nVisit ${settings.businessName} for creative design, presentations, data solutions, and digital support:\n${shareUrl}\n\nPhone / WhatsApp: ${settings.whatsapp}`,
  );

  return (
    <footer className="bg-[#0C0C0C] border-t border-white/10 py-14">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10 pb-10 border-b border-white/10">
          <div className="md:col-span-5 space-y-3">
            <p className="font-display text-2xl font-bold text-white tracking-wide">
              {settings.businessName}
            </p>
            <p className="text-sm text-neutral-400 max-w-sm leading-relaxed">
              {settings.tagline} Founded by {settings.founderName} in {settings.location}.
            </p>
            <p className="font-mono-data text-xs text-[#D4AF37]">
              {settings.phone} {settings.email ? `· ${settings.email}` : ''}
            </p>
          </div>

          <div className="md:col-span-3 space-y-2.5">
            <p className="text-xs font-semibold uppercase tracking-widest text-neutral-400">
              Studio
            </p>
            <ul className="space-y-2 text-sm text-neutral-300">
              {(['home', 'services', 'portfolio', 'about', 'contact'] as PageRoute[]).map(
                (route) => (
                  <li key={route}>
                    <button
                      type="button"
                      onClick={() => onNavigate(route)}
                      className="hover:text-[#D4AF37] transition-colors capitalize cursor-pointer"
                    >
                      {route === 'about' ? 'About Us' : route === 'contact' ? 'Contact Us' : route}
                    </button>
                  </li>
                ),
              )}
            </ul>
          </div>

          <div className="md:col-span-4 space-y-2.5">
            <p className="text-xs font-semibold uppercase tracking-widest text-neutral-400">
              Policies &amp; Operations
            </p>
            <ul className="space-y-2 text-sm text-neutral-300">
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('terms')}
                  className="hover:text-[#D4AF37] transition-colors cursor-pointer"
                >
                  Terms and Conditions
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('privacy')}
                  className="hover:text-[#D4AF37] transition-colors cursor-pointer"
                >
                  Privacy Policy
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('refund')}
                  className="hover:text-[#D4AF37] transition-colors cursor-pointer"
                >
                  Refund Policy
                </button>
              </li>
              <li className="pt-2 flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={() => onNavigate('admin')}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-neutral-400 hover:text-[#D4AF37] transition-colors cursor-pointer"
                >
                  <Lock className="w-3.5 h-3.5" />
                  <span>Admin Dashboard</span>
                </button>
                <a
                  href={quickMailHref}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-neutral-400 hover:text-[#D4AF37] transition-colors"
                >
                  <Mail className="w-3.5 h-3.5" />
                  <span>Email Website Link</span>
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-neutral-500">
          <p>
            © {year} {settings.businessName}. All rights reserved.
          </p>
          <p>Crafted in India · Currency: INR (₹)</p>
        </div>
      </div>
    </footer>
  );
}
