import { ArrowRight, Maximize2, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  PORTFOLIO_CATEGORIES,
  type PortfolioCategory,
  type PortfolioProject,
} from '../types/studio';
import { StudioImage } from './StudioImage';

interface PortfolioSectionProps {
  projects: PortfolioProject[];
  loading: boolean;
  onOrderSimilar: (projectTitle: string) => void;
}

export function PortfolioSection({
  projects,
  loading,
  onOrderSimilar,
}: PortfolioSectionProps) {
  const [activeCategory, setActiveCategory] = useState<'All' | PortfolioCategory>('All');
  const [lightboxProject, setLightboxProject] = useState<PortfolioProject | null>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setLightboxProject(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const filtered =
    activeCategory === 'All'
      ? projects
      : projects.filter((p) => p.category === activeCategory);

  return (
    <section id="portfolio" className="py-16 lg:py-24 bg-[#141414] border-y border-white/10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
          <div className="max-w-2xl">
            <p className="text-xs font-medium tracking-[0.2em] text-[#D4AF37] uppercase mb-3">
              Selected Works
            </p>
            <h2 className="font-display text-3xl sm:text-4xl lg:text-5xl font-semibold text-white leading-tight">
              Studio Portfolio &amp; Samples
            </h2>
          </div>

          <div
            className="flex flex-wrap items-center gap-1.5 p-1.5 bg-[#101010] border border-white/10 rounded-xl"
            role="tablist"
            aria-label="Filter portfolio by category"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeCategory === 'All'}
              onClick={() => setActiveCategory('All')}
              className={`px-3.5 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                activeCategory === 'All'
                  ? 'bg-[#D4AF37] text-[#101010] font-semibold'
                  : 'text-neutral-300 hover:text-white'
              }`}
            >
              All Works
            </button>
            {PORTFOLIO_CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                role="tab"
                aria-selected={activeCategory === cat}
                onClick={() => setActiveCategory(cat)}
                className={`px-3.5 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                  activeCategory === cat
                    ? 'bg-[#D4AF37] text-[#101010] font-semibold'
                    : 'text-neutral-300 hover:text-white'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="h-80 rounded-xl bg-[#1C1C1C] border border-white/10 p-5"
              />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="rounded-xl bg-[#1C1C1C] border border-white/10 p-10 text-center">
            <p className="text-neutral-300 text-sm">
              No projects published in {activeCategory} yet.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filtered.map((project, idx) => {
              const isHeroTile = activeCategory === 'All' && idx === 0 && filtered.length >= 4;
              return (
                <article
                  key={project.id}
                  onClick={() => setLightboxProject(project)}
                  className={`group cursor-pointer bg-[#1C1C1C] border border-white/10 rounded-xl overflow-hidden flex flex-col justify-between transition-transform duration-200 hover:-translate-y-1 hover:border-[#D4AF37]/50 ${
                    isHeroTile ? 'md:col-span-2' : ''
                  }`}
                >
                  <div
                    className={`relative overflow-hidden bg-[#101010] ${
                      isHeroTile ? 'aspect-[16/9]' : 'aspect-[4/3]'
                    }`}
                  >
                    <StudioImage
                      src={project.imageUrl}
                      alt={project.title}
                      titleFallback={project.title}
                      className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                    <div
                      className="absolute inset-0 bg-gradient-to-t from-[#1C1C1C]/90 via-transparent to-transparent"
                      aria-hidden="true"
                    />
                    <span className="absolute top-4 right-4 w-9 h-9 rounded-lg bg-[#101010]/75 border border-white/15 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                      <Maximize2 className="w-4 h-4 text-[#D4AF37]" />
                    </span>
                  </div>

                  <div className="p-6">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-neutral-400 mb-2">
                      <span className="text-[#D4AF37]">{project.category}</span>
                      <span aria-hidden="true">·</span>
                      <span>{project.clientName}</span>
                    </div>

                    <h3 className="text-lg sm:text-xl font-semibold text-white mb-2">
                      {project.title}
                    </h3>

                    <p className="text-sm text-neutral-300 leading-relaxed line-clamp-2 mb-4">
                      {project.summary}
                    </p>

                    {project.outcomeMetric && (
                      <p className="text-xs font-medium text-neutral-200 pt-3 border-t border-white/10">
                        {project.outcomeMetric}
                      </p>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {/* Fullscreen Lightbox */}
      {lightboxProject && (
        <div
          className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="lightbox-title"
          onClick={() => setLightboxProject(null)}
        >
          <div
            className="bg-[#1C1C1C] border border-white/15 rounded-xl max-w-3xl w-full max-h-[92vh] overflow-y-auto shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="relative bg-[#101010] aspect-[16/10] overflow-hidden">
              <StudioImage
                src={lightboxProject.imageUrl}
                alt={lightboxProject.title}
                titleFallback={lightboxProject.title}
                className="w-full h-full object-contain bg-[#101010]"
              />
              <button
                type="button"
                onClick={() => setLightboxProject(null)}
                aria-label="Close lightbox"
                className="absolute top-4 right-4 w-10 h-10 rounded-lg bg-[#101010]/85 border border-white/20 text-white hover:text-[#D4AF37] flex items-center justify-center cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 sm:p-8">
              <div className="flex flex-wrap items-center gap-2 text-xs text-neutral-400 mb-2">
                <span className="text-[#D4AF37]">{lightboxProject.category}</span>
                <span aria-hidden="true">·</span>
                <span>Client: {lightboxProject.clientName}</span>
                {lightboxProject.outcomeMetric && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="text-neutral-200">{lightboxProject.outcomeMetric}</span>
                  </>
                )}
              </div>

              <h3
                id="lightbox-title"
                className="font-display text-3xl font-semibold text-white mb-3"
              >
                {lightboxProject.title}
              </h3>

              <p className="text-sm sm:text-base text-neutral-300 leading-relaxed mb-6">
                {lightboxProject.summary}
              </p>

              <div className="flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setLightboxProject(null)}
                  className="px-5 py-2.5 text-sm font-medium text-neutral-300 border border-white/15 rounded-lg hover:text-white cursor-pointer"
                >
                  Close
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const title = lightboxProject.title;
                    setLightboxProject(null);
                    onOrderSimilar(title);
                  }}
                  className="px-6 py-2.5 text-sm font-semibold bg-[#D4AF37] text-[#101010] rounded-lg hover:bg-[#E5C76B] transition-colors inline-flex items-center gap-2 cursor-pointer"
                >
                  <span>Order Similar Project</span>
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
