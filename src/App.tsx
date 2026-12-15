import { useCallback, useEffect, useState } from 'react';
import { AboutSection } from './components/AboutSection';
import { AdminDashboard } from './components/AdminDashboard';
import { ContactSection } from './components/ContactSection';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Footer } from './components/Footer';
import { HeroSection } from './components/HeroSection';
import { LegalPage } from './components/LegalPages';
import { Navbar } from './components/Navbar';
import { OrderModal } from './components/OrderModal';
import { PortfolioSection } from './components/PortfolioSection';
import { Preloader } from './components/Preloader';
import { ServicesSection } from './components/ServicesSection';
import {
  DEFAULT_BUSINESS_SETTINGS,
  DEFAULT_PAYMENT_CONFIG,
  DEFAULT_PORTFOLIO,
  DEFAULT_SERVICES,
} from './data/seedDefaults';
import { testConnection } from './lib/firebase';
import {
  fetchBusinessSettings,
  fetchPaymentConfig,
  fetchPortfolio,
  fetchServices,
  recordWebsiteVisit,
} from './lib/studioApi';
import type {
  BusinessSettings,
  PageRoute,
  PaymentConfig,
  PortfolioProject,
  ServiceItem,
} from './types/studio';

const VALID_ROUTES: Set<PageRoute> = new Set([
  'home',
  'services',
  'portfolio',
  'about',
  'contact',
  'admin',
  'terms',
  'privacy',
  'refund',
]);

function readRouteFromPath(): PageRoute {
  if (typeof window === 'undefined') return 'home';
  const path = window.location.pathname.replace(/^\/+|\/+$/g, '').toLowerCase();
  if (VALID_ROUTES.has(path as PageRoute)) {
    return path as PageRoute;
  }
  const hash = window.location.hash.replace(/^#/, '').toLowerCase();
  if (VALID_ROUTES.has(hash as PageRoute)) {
    return hash as PageRoute;
  }
  return 'home';
}

export default function App() {
  const [route, setRoute] = useState<PageRoute>(() => readRouteFromPath());
  const [services, setServices] = useState<ServiceItem[]>(DEFAULT_SERVICES);
  const [portfolio, setPortfolio] = useState<PortfolioProject[]>(DEFAULT_PORTFOLIO);
  const [settings, setSettings] = useState<BusinessSettings>(DEFAULT_BUSINESS_SETTINGS);
  const [paymentConfig, setPaymentConfig] = useState<PaymentConfig>(DEFAULT_PAYMENT_CONFIG);
  const [isCatalogSeeded, setIsCatalogSeeded] = useState(false);
  const [loadingCatalog, setLoadingCatalog] = useState(true);

  const [orderModalOpen, setOrderModalOpen] = useState(false);
  const [orderInitialService, setOrderInitialService] = useState<ServiceItem | null>(null);

  const loadPublicData = useCallback(async () => {
    setLoadingCatalog(true);
    try {
      await testConnection();
      const [svcRes, portRes, bizRes, payRes] = await Promise.all([
        fetchServices(),
        fetchPortfolio(),
        fetchBusinessSettings(),
        fetchPaymentConfig(),
      ]);
      setServices(svcRes.items);
      setPortfolio(portRes.items);
      setSettings(bizRes.settings);
      setPaymentConfig(payRes.config);
      setIsCatalogSeeded(svcRes.isSeeded || portRes.isSeeded || bizRes.isSeeded);
    } catch (err) {
      console.error('Failed to load studio catalog:', err);
    } finally {
      setLoadingCatalog(false);
    }
  }, []);

  useEffect(() => {
    loadPublicData();
  }, [loadPublicData]);

  useEffect(() => {
    if (route !== 'admin') {
      void recordWebsiteVisit(route);
    }
  }, [route]);

  useEffect(() => {
    const handlePopState = () => {
      setRoute(readRouteFromPath());
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const navigate = (nextRoute: PageRoute) => {
    setRoute(nextRoute);
    const nextUrl = nextRoute === 'home' ? '/' : `/${nextRoute}`;
    window.history.pushState({}, '', nextUrl);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenOrder = (service: ServiceItem | null = null) => {
    setOrderInitialService(service);
    setOrderModalOpen(true);
  };

  return (
    <ErrorBoundary>
      <div className="min-h-screen bg-[#101010] text-white flex flex-col">
        <Preloader />

        <Navbar
          currentRoute={route}
          onNavigate={navigate}
          onOpenOrder={() => handleOpenOrder(null)}
        />

        <main className="flex-1">
          {route === 'home' && (
            <>
              <HeroSection
                settings={settings}
                onExploreServices={() => navigate('services')}
                onContactUs={() => navigate('contact')}
              />
              <ServicesSection
                services={services}
                loading={loadingCatalog}
                onPlaceOrder={(svc) => handleOpenOrder(svc)}
              />
              <PortfolioSection
                projects={portfolio}
                loading={loadingCatalog}
                onOrderSimilar={() => handleOpenOrder(null)}
              />
              <AboutSection
                settings={settings}
                onContact={() => navigate('contact')}
              />
              <ContactSection settings={settings} />
            </>
          )}

          {route === 'services' && (
            <ServicesSection
              services={services}
              loading={loadingCatalog}
              onPlaceOrder={(svc) => handleOpenOrder(svc)}
              showAllHeading
            />
          )}

          {route === 'portfolio' && (
            <PortfolioSection
              projects={portfolio}
              loading={loadingCatalog}
              onOrderSimilar={() => handleOpenOrder(null)}
            />
          )}

          {route === 'about' && (
            <AboutSection
              settings={settings}
              onContact={() => navigate('contact')}
            />
          )}

          {route === 'contact' && <ContactSection settings={settings} />}

          {(route === 'terms' || route === 'privacy' || route === 'refund') && (
            <LegalPage route={route} settings={settings} onBack={navigate} />
          )}

          {route === 'admin' && (
            <AdminDashboard
              services={services}
              portfolio={portfolio}
              settings={settings}
              paymentConfig={paymentConfig}
              isCatalogSeeded={isCatalogSeeded}
              onRefreshPublicData={loadPublicData}
            />
          )}
        </main>

        <Footer settings={settings} onNavigate={navigate} />

        <OrderModal
          isOpen={orderModalOpen}
          onClose={() => setOrderModalOpen(false)}
          services={services}
          initialService={orderInitialService}
          settings={settings}
          paymentConfig={paymentConfig}
        />
      </div>
    </ErrorBoundary>
  );
}
