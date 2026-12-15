import {
  ArrowRight,
  Briefcase,
  Check,
  Clock,
  Layers,
  Megaphone,
  PenTool,
  Presentation,
  Share2,
  Table2,
  X,
} from 'lucide-react';
import { useState } from 'react';
import type { ServiceItem } from '../types/studio';
import { StudioImage } from './StudioImage';

interface ServicesSectionProps {
  services: ServiceItem[];
  loading: boolean;
  onPlaceOrder: (service: ServiceItem) => void;
  showAllHeading?: boolean;
}

function ServiceIcon({ name }: { name: string }) {
  const cls = 'w-5 h-5 text-[#D4AF37] shrink-0';
  switch (name) {
    case 'Table2':
      return <Table2 className={cls} />;
    case 'Megaphone':
      return <Megaphone className={cls} />;
    case 'Presentation':
      return <Presentation className={cls} />;
    case 'PenTool':
      return <PenTool className={cls} />;
    case 'Share2':
      return <Share2 className={cls} />;
    case 'Briefcase':
      return <Briefcase className={cls} />;
    default:
      return <Layers className={cls} />;
  }
}

export function ServicesSection({
  services,
  loading,
  onPlaceOrder,
  showAllHeading = false,
}: ServicesSectionProps) {
  const [selectedService, setSelectedService] = useState<ServiceItem | null>(null);
  const activeServices = services.filter((s) => s.active);

  return (
    <section id="services" className="py-16 lg:py-24 bg-[#101010]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
          <div className="max-w-2xl">
            <p className="text-xs font-medium tracking-[0.2em] text-[#D4AF37] uppercase mb-3">
              Studio Capabilities
            </p>
            <h2 className="font-display text-3xl sm:text-4xl lg:text-5xl font-semibold text-white leading-tight">
              {showAllHeading
                ? 'Digital Services Tailored for Growth'
                : 'Precision Services Built Around Your Goals'}
            </h2>
          </div>
          <p className="text-sm sm:text-base text-neutral-400 max-w-md leading-relaxed">
            Clear INR pricing, direct communication, and reliable execution for students,
            creators, and growing enterprises.
          </p>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <div
                key={n}
                className="h-96 rounded-xl bg-[#1C1C1C] border border-white/10 p-6 flex flex-col justify-between"
              >
                <div className="h-44 rounded-lg bg-white/5" />
                <div className="space-y-3">
                  <div className="h-5 w-2/3 bg-white/5 rounded" />
                  <div className="h-4 w-full bg-white/5 rounded" />
                </div>
                <div className="h-10 w-full bg-white/5 rounded-lg" />
              </div>
            ))}
          </div>
        ) : activeServices.length === 0 ? (
          <div className="rounded-xl bg-[#1C1C1C] border border-white/10 p-10 text-center">
            <p className="text-neutral-300 text-base">
              Services are currently being updated. Contact us on WhatsApp for custom requirements.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {activeServices.map((service, index) => (
              <article
                key={service.id}
                className="group bg-[#1C1C1C] border border-white/10 rounded-xl overflow-hidden flex flex-col justify-between transition-transform duration-200 hover:-translate-y-1 hover:border-[#D4AF37]/45"
              >
                <div>
                  <div className="relative aspect-[4/3] overflow-hidden bg-[#141414]">
                    <StudioImage
                      src={service.imageUrl}
                      alt={service.title}
                      titleFallback={service.title}
                      className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                    <div
                      className="absolute inset-0 bg-gradient-to-t from-[#1C1C1C] via-transparent to-transparent"
                      aria-hidden="true"
                    />
                  </div>

                  <div className="p-6 pb-4">
                    <div className="flex items-center justify-between gap-3 mb-3">
                      <div className="flex items-center gap-2 text-xs text-neutral-400">
                        <span>{String(index + 1).padStart(2, '0')}.</span>
                        <span>{service.category}</span>
                        <span aria-hidden="true">·</span>
                        <span>{service.deliveryTime}</span>
                      </div>
                      <ServiceIcon name={service.iconName} />
                    </div>

                    <h3 className="text-xl font-semibold text-white mb-2.5">
                      {service.title}
                    </h3>

                    <p className="text-sm text-neutral-300 leading-relaxed line-clamp-3">
                      {service.shortDescription}
                    </p>
                  </div>
                </div>

                <div className="px-6 pb-6 pt-4 border-t border-white/10 mt-auto">
                  <div className="flex items-baseline justify-between mb-4">
                    <span className="text-xs text-neutral-400">Starting at</span>
                    <span className="font-display text-2xl font-semibold text-[#D4AF37] tabular-nums">
                      ₹{service.priceInr.toLocaleString('en-IN')}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => setSelectedService(service)}
                      className="px-4 py-2.5 text-xs font-medium text-neutral-200 bg-[#141414] border border-white/15 rounded-lg hover:border-[#D4AF37]/50 hover:text-white transition-colors whitespace-nowrap cursor-pointer"
                    >
                      View Details
                    </button>
                    <button
                      type="button"
                      onClick={() => onPlaceOrder(service)}
                      className="px-4 py-2.5 text-xs font-semibold text-[#101010] bg-[#D4AF37] rounded-lg hover:bg-[#E5C76B] transition-colors whitespace-nowrap inline-flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <span>Place Order</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>

      {/* Service Details Modal */}
      {selectedService && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="service-detail-title"
          onClick={() => setSelectedService(null)}
        >
          <div
            className="bg-[#1C1C1C] border border-white/15 rounded-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="relative aspect-[16/9] bg-[#141414] overflow-hidden">
              <StudioImage
                src={selectedService.imageUrl}
                alt={selectedService.title}
                titleFallback={selectedService.title}
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#1C1C1C] via-black/30 to-transparent" />
              <button
                type="button"
                onClick={() => setSelectedService(null)}
                aria-label="Close details"
                className="absolute top-4 right-4 w-10 h-10 rounded-lg bg-[#101010]/85 border border-white/20 text-white hover:text-[#D4AF37] flex items-center justify-center cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 sm:p-8">
              <div className="flex flex-wrap items-center gap-2 text-xs text-neutral-400 mb-2">
                <span>{selectedService.category}</span>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5 text-[#D4AF37]" />
                  {selectedService.deliveryTime}
                </span>
              </div>

              <div className="flex flex-wrap items-baseline justify-between gap-4 mb-4">
                <h3
                  id="service-detail-title"
                  className="font-display text-3xl font-semibold text-white"
                >
                  {selectedService.title}
                </h3>
                <p className="font-display text-2xl font-semibold text-[#D4AF37] tabular-nums">
                  Starting ₹{selectedService.priceInr.toLocaleString('en-IN')}
                </p>
              </div>

              <p className="text-sm sm:text-base text-neutral-300 leading-relaxed mb-6">
                {selectedService.fullDescription}
              </p>

              <div className="border-t border-white/10 pt-5 mb-7">
                <p className="text-xs font-medium uppercase tracking-wider text-neutral-400 mb-3">
                  Included Deliverables
                </p>
                <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {selectedService.features.map((feat, idx) => (
                    <li
                      key={idx}
                      className="flex items-start gap-2.5 text-sm text-neutral-200"
                    >
                      <Check className="w-4 h-4 text-[#D4AF37] shrink-0 mt-0.5" />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="flex flex-wrap items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setSelectedService(null)}
                  className="px-5 py-2.5 text-sm font-medium text-neutral-300 hover:text-white border border-white/15 rounded-lg cursor-pointer"
                >
                  Close
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const svc = selectedService;
                    setSelectedService(null);
                    onPlaceOrder(svc);
                  }}
                  className="px-6 py-2.5 text-sm font-semibold bg-[#D4AF37] text-[#101010] rounded-lg hover:bg-[#E5C76B] transition-colors inline-flex items-center gap-2 cursor-pointer"
                >
                  <span>Order {selectedService.title}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
