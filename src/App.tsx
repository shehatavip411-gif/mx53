import { useEffect, useRef, useState } from 'react';
import { AboutAgency } from './components/AboutAgency';
import { AdminDashboard } from './components/AdminDashboard';
import { Footer } from './components/Footer';
import { HeroShowcase } from './components/HeroShowcase';
import { Navbar } from './components/Navbar';
import { ServiceRequestForm } from './components/ServiceRequestForm';
import { ServicesBento } from './components/ServicesBento';
import { SERVICES, SERVICE_OPTIONS } from './data/nervoData';

function isAdminLocation(): boolean {
  const path = window.location.pathname.replace(/\/+$/, '');
  return path === '/admin' || window.location.hash === '#admin';
}

export default function App() {
  const [viewMode, setViewMode] = useState<'public' | 'admin'>(() =>
    isAdminLocation() ? 'admin' : 'public'
  );
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [selectedService, setSelectedService] = useState<string>(SERVICE_OPTIONS[0]);
  const nameInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const syncRoute = () => {
      setViewMode(isAdminLocation() ? 'admin' : 'public');
    };
    window.addEventListener('hashchange', syncRoute);
    window.addEventListener('popstate', syncRoute);
    return () => {
      window.removeEventListener('hashchange', syncRoute);
      window.removeEventListener('popstate', syncRoute);
    };
  }, []);

  const openPublic = () => {
    window.history.replaceState(null, '', '/');
    setViewMode('public');
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const scrollToForm = (focusName = true) => {
    const el = document.getElementById('apply-form');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    if (focusName) {
      window.setTimeout(() => {
        nameInputRef.current?.focus({ preventScroll: true });
      }, 450);
    }
  };

  const handleSelectServiceOption = (serviceOptionValue: string) => {
    setSelectedService(serviceOptionValue);
    scrollToForm(true);
  };

  const handleSelectServiceFromSlide = (serviceId: string) => {
    const matched = SERVICES.find((s) => s.id === serviceId);
    if (matched) {
      setSelectedService(matched.serviceOptionValue);
    }
    scrollToForm(true);
  };

  if (viewMode === 'admin') {
    return (
      <AdminDashboard
        token={adminToken}
        onTokenChange={setAdminToken}
        onBackToSite={openPublic}
      />
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#F6F7F9] text-[#0F172A]">
      <Navbar onApplyClick={() => scrollToForm(true)} />

      <main className="flex-1">
        <HeroShowcase
          onApplyClick={() => scrollToForm(true)}
          onSelectServiceFromSlide={handleSelectServiceFromSlide}
        />
        <AboutAgency />
        <ServicesBento onSelectService={handleSelectServiceOption} />
        <ServiceRequestForm
          selectedService={selectedService}
          onServiceChange={setSelectedService}
          nameInputRef={nameInputRef}
        />
      </main>

      <Footer />
    </div>
  );
}
