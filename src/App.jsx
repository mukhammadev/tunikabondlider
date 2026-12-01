import React, { useState, useEffect, lazy, Suspense } from 'react';
import { translations } from './data/translations';
import { Navbar } from './components/Navbar';
import { Hero } from './components/Hero';
import { Products } from './components/Products';
import { ColorSwatches } from './components/ColorSwatches';
import { Portfolio } from './components/Portfolio';
import { WhyUs } from './components/WhyUs';
import { Process } from './components/Process';
import { FAQ } from './components/FAQ';
import { ContactSection } from './components/ContactSection';
import { Footer } from './components/Footer';
import { ProductModal } from './components/ProductModal';
import { LeadModal } from './components/LeadModal';
import { QuickActions } from './components/QuickActions';
import { TrustAndReviews } from './components/TrustAndReviews';
import { TeamSection } from './components/TeamSection';
import { BrandIntro } from './components/BrandIntro';
import { HomeNavigationBento } from './components/HomeNavigationBento';
import { PageBanner } from './components/PageBanner';
const AdminDashboard = lazy(() =>
  import('./components/admin/AdminDashboard').then((m) => ({ default: m.AdminDashboard }))
);
const AdminAuthModal = lazy(() =>
  import('./components/admin/AdminAuthModal').then((m) => ({ default: m.AdminAuthModal }))
);
import { getStoredUser, clearAuthSession, apiVerifySession, apiGetProducts, apiGetPortfolio, apiGetTeam, apiGetSwatches } from './services/api';

const VALID_PAGES = ['home', 'products', 'portfolio', 'about', 'contact'];

export function App() {
  const checkIsAdminRoute = () => {
    if (typeof window === 'undefined') return false;
    const path = (window.location.pathname || '').toLowerCase().replace(/\/+$/, '');
    const hash = (window.location.hash || '').toLowerCase().replace(/\/+$/, '');
    return path === '/admin' || path.startsWith('/admin/') || path === '/admin.html' || hash === '#admin';
  };

  const [isAdminOpen, setIsAdminOpen] = useState(checkIsAdminRoute);

  const getPageFromHash = () => {
    const hash = window.location.hash.replace('#', '').toLowerCase();
    if (hash === 'admin') {
      return 'home';
    }
    if (VALID_PAGES.includes(hash)) return hash;
    return 'home';
  };

  const [currentPage, setCurrentPage] = useState(getPageFromHash);

  const navigateToPage = (pageId) => {
    if (VALID_PAGES.includes(pageId)) {
      setCurrentPage(pageId);
      window.location.hash = pageId;
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleOpenAdmin = () => {
    setIsAdminOpen(true);
    if (!window.location.pathname.toLowerCase().startsWith('/admin') && window.location.hash.toLowerCase() !== '#admin') {
      window.history.pushState(null, '', '/admin');
    }
  };

  const handleCloseAdmin = () => {
    setShowBrandIntro(false);
    setIsAdminOpen(false);
    if ((window.location.pathname || '').toLowerCase().startsWith('/admin')) {
      window.history.pushState(null, '', '/');
    } else if (window.location.hash.toLowerCase() === '#admin') {
      window.history.replaceState(null, '', window.location.pathname || '/');
    }
  };

  useEffect(() => {
    const handleLocationChange = () => {
      if (checkIsAdminRoute()) {
        setIsAdminOpen(true);
        return;
      }
      setIsAdminOpen(false);
      const page = getPageFromHash();
      setCurrentPage(page);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    window.addEventListener('hashchange', handleLocationChange);
    window.addEventListener('popstate', handleLocationChange);
    return () => {
      window.removeEventListener('hashchange', handleLocationChange);
      window.removeEventListener('popstate', handleLocationChange);
    };
  }, []);

  // Secret Pro-Admin Keyboard Shortcuts:
  // 1. Ctrl + Shift + A (or Cmd + Shift + A on Mac)
  // 2. Typing 'admin' anywhere on the page
  useEffect(() => {
    let typedBuffer = '';
    let bufferTimer = null;

    const handleKeyDown = (e) => {
      // Shortcut: Ctrl+Shift+A or Cmd+Shift+A
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && (e.key === 'A' || e.key === 'a')) {
        e.preventDefault();
        setIsAdminOpen((prev) => {
          if (prev) {
            handleCloseAdmin();
            return false;
          } else {
            handleOpenAdmin();
            return true;
          }
        });
        return;
      }

      // Ignore if user is currently typing in an input or textarea
      const target = e.target;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)) {
        return;
      }

      if (e.key && e.key.length === 1) {
        typedBuffer += e.key.toLowerCase();
        clearTimeout(bufferTimer);
        bufferTimer = setTimeout(() => { typedBuffer = ''; }, 1500);

        if (typedBuffer.endsWith('admin')) {
          typedBuffer = '';
          handleOpenAdmin();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      clearTimeout(bufferTimer);
    };
  }, []);

  const [currentLang, setCurrentLang] = useState(() => {
    return localStorage.getItem('tl_lang') || 'uz';
  });

  // Day & Night mode — uses Tailwind's standard darkMode: 'class'
  // dark class present = dark mode; no dark class = light mode
  const [theme, setTheme] = useState(() => {
    const saved = localStorage.getItem('tl_theme');
    return saved || 'dark'; // default dark
  });

  useEffect(() => {
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
      document.documentElement.classList.remove('light');
    } else {
      document.documentElement.classList.remove('dark');
      document.documentElement.classList.add('light'); // keep for our CSS overrides
    }
    localStorage.setItem('tl_theme', theme);
  }, [theme]);

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  // Splash Brand Intro animation on site load & refresh
  const [showBrandIntro, setShowBrandIntro] = useState(true);

  // Dynamic products, portfolio, team & swatches state from CMS
  const [productsList, setProductsList] = useState([]);
  const [portfolioList, setPortfolioList] = useState([]);
  const [teamList, setTeamList] = useState([]);
  const [swatchesList, setSwatchesList] = useState([]);

  // Modals state
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [leadModalOpen, setLeadModalOpen] = useState(false);
  const [leadModalData, setLeadModalData] = useState(null);
  const [activeMasterId, setActiveMasterId] = useState(null);

  // Admin state
  const [currentUser, setCurrentUser] = useState(() => getStoredUser());

  const t = translations[currentLang] || translations.uz;

  const handleLangChange = (newLang) => {
    setCurrentLang(newLang);
    localStorage.setItem('tl_lang', newLang);
    document.documentElement.lang = newLang;
  };

  useEffect(() => {
    document.documentElement.lang = currentLang;
  }, [currentLang]);

  // Isolate document title & robots directive between public site and /admin portal
  useEffect(() => {
    const robotsMeta = document.querySelector('meta[name="robots"]');
    if (isAdminOpen) {
      document.title = "TL Admin – Boshqaruv Paneli | Tunikabond Lider";
      if (robotsMeta) robotsMeta.setAttribute('content', 'noindex, nofollow');
    } else {
      document.title = "Tunikabond Lider – Premium Fasad va Tom Yechimlari | O'zbekiston";
      if (robotsMeta) robotsMeta.setAttribute('content', 'index, follow');
    }
  }, [isAdminOpen]);

  useEffect(() => {
    if (!isAdminOpen || !currentUser) return;
    let active = true;
    apiVerifySession().then((res) => {
      if (!active) return;
      if (!res.valid) {
        setCurrentUser(null);
      } else if (res.user) {
        setCurrentUser(res.user);
      }
    });
    return () => { active = false; };
  }, [isAdminOpen]);

  // Fetch dynamic products, portfolio, team members, and swatches resiliently
  const loadDynamicData = async () => {
    const results = await Promise.allSettled([
      apiGetProducts(),
      apiGetPortfolio(),
      apiGetTeam(),
      apiGetSwatches()
    ]);
    if (results[0]?.status === 'fulfilled' && Array.isArray(results[0].value)) {
      setProductsList(results[0].value);
    }
    if (results[1]?.status === 'fulfilled' && Array.isArray(results[1].value)) {
      setPortfolioList(results[1].value);
    }
    if (results[2]?.status === 'fulfilled' && Array.isArray(results[2].value)) {
      setTeamList(results[2].value);
    }
    if (results[3]?.status === 'fulfilled' && Array.isArray(results[3].value)) {
      setSwatchesList(results[3].value);
    }
  };

  useEffect(() => {
    loadDynamicData();
    const handleUpdate = () => {
      loadDynamicData();
    };
    window.addEventListener('tunikabond_data_updated', handleUpdate);
    window.addEventListener('storage', handleUpdate);

    // Refresh data when user focuses tab or every 20 seconds
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        loadDynamicData();
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);
    const interval = setInterval(loadDynamicData, 20000);

    return () => {
      clearInterval(interval);
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('tunikabond_data_updated', handleUpdate);
      window.removeEventListener('storage', handleUpdate);
    };
  }, []);

  // Modals handlers
  const handleOpenLeadModal = (serviceName = "Bepul o'lchash va konsultatsiya") => {
    setLeadModalData({ service: serviceName, source: "Tezkor tugma" });
    setLeadModalOpen(true);
  };


  const handleOpenSwatchModal = (swatchName) => {
    setLeadModalData({
      service: `${t.swatches?.badge || "Rang namunasi"}: ${swatchName}`,
      source: t.nav?.swatches || "Ranglar va teksturalar palitrasi"
    });
    setLeadModalOpen(true);
  };

  const handleOpenProductOrder = (productName) => {
    setLeadModalData({
      service: `${t.products?.badge || "Mahsulot buyurtmasi"}: ${productName}`,
      source: t.nav?.products || "Mahsulotlar katalogi"
    });
    setLeadModalOpen(true);
  };

  const handleOpenMasterModal = (masterName) => {
    setLeadModalData({
      service: `${t.team?.callMaster || "Usta chaqirish"}: ${masterName}`,
      source: t.nav?.team || "Ustalar"
    });
    setLeadModalOpen(true);
  };

  // Dedicated, completely separate Admin UI when /admin or admin mode is active
  // (never mounts public homepage DOM underneath for clean structure & SEO)
  if (isAdminOpen) {
    return (
      <Suspense
        fallback={
          <div className="min-h-screen bg-brand-dark flex items-center justify-center text-white text-sm font-bold">
            Yuklanmoqda...
          </div>
        }
      >
        {currentUser ? (
          <AdminDashboard
            currentUser={currentUser}
            onLogout={() => {
              clearAuthSession();
              setCurrentUser(null);
              handleCloseAdmin();
            }}
            onClose={handleCloseAdmin}
            onDataChanged={loadDynamicData}
            isStandaloneApp={false}
            productsList={productsList}
            portfolioList={portfolioList}
            teamList={teamList}
            swatchesList={swatchesList}
          />
        ) : (
          <AdminAuthModal
            isOpen={isAdminOpen}
            onClose={handleCloseAdmin}
            onLoginSuccess={(user) => {
              setCurrentUser(user);
              setIsAdminOpen(true);
            }}
          />
        )}
      </Suspense>
    );
  }

  return (
    <div className="min-h-screen bg-brand-dark text-slate-900 dark:text-slate-100 flex flex-col font-sans selection:bg-brand-red selection:text-white">
      
      {/* Brand Intro & Splash Screen Animation on Site Load & Refresh */}
      {showBrandIntro && (
        <BrandIntro onComplete={() => setShowBrandIntro(false)} t={t} />
      )}

      {/* Navigation Header */}
      <Navbar
        currentLang={currentLang}
        setLang={handleLangChange}
        t={t}
        onOpenLeadModal={handleOpenLeadModal}
        currentUser={currentUser}
        onOpenAdmin={handleOpenAdmin}
        theme={theme}
        toggleTheme={toggleTheme}
        currentPage={currentPage}
        onNavigate={navigateToPage}
      />

      {/* Main Content Sections */}
      <main className="flex-grow">
        
        {/* ═══ 1. BOSH SAHIFA (HOME) ═══ */}
        {currentPage === 'home' && (
          <div className="animate-fadeIn">
            {/* Hero Section */}
            <Hero
              t={t}
              onOpenLeadModal={handleOpenLeadModal}
              onNavigate={navigateToPage}
            />

            {/* Quick Navigation Hub / Bento */}
            <HomeNavigationBento
              t={t}
              onNavigate={navigateToPage}
            />

            {/* Why Choose Us */}
            <WhyUs
              t={t}
            />

            {/* Warranty & Reviews */}
            <TrustAndReviews
              onOpenLeadModal={handleOpenLeadModal}
              t={t}
              currentLang={currentLang}
            />

            {/* Contact / Location */}
            <ContactSection
              t={t}
            />
          </div>
        )}

        {/* ═══ 2. MAHSULOTLAR VA KATALOG PAGE ═══ */}
        {currentPage === 'products' && (
          <div className="animate-fadeIn">
            <PageBanner
              title={t.pages?.products?.title || "Mahsulotlar Katalogi va Ranglar"}
              subtitle={t.pages?.products?.subtitle || "Rossiya va Xitoyning sertifikatlangan Tunikabond, Alyukabond panellari, naves va karnizlar palitrasi."}
              badge={t.pages?.products?.badge || "Katalog & Ranglar"}
              breadcrumb={t.pages?.products?.breadcrumb || "Katalog"}
              homeText={t.nav?.home || "Bosh sahifa"}
              onBackToHome={() => navigateToPage('home')}
            />
            <Products
              currentLang={currentLang}
              t={t}
              items={productsList}
              onSelectProduct={setSelectedProduct}
            />
            <ColorSwatches
              currentLang={currentLang}
              t={t}
              onOpenLeadModalWithSwatch={handleOpenSwatchModal}
              swatchesList={swatchesList}
            />
          </div>
        )}

        {/* ═══ 4. LOYIHALAR VA USTARLAR PAGE ═══ */}
        {currentPage === 'portfolio' && (
          <div className="animate-fadeIn">
            <PageBanner
              title={t.pages?.portfolio?.title || "Bajarilgan Loyihalar va Professional Ustalar"}
              subtitle={t.pages?.portfolio?.subtitle || "2000+ muvaffaqiyatli topshirilgan kottedj, savdo binosi va shaxsiy xonadonlar fasadlari hamda tajribali ustalar jamoasi."}
              badge={t.pages?.portfolio?.badge || "Loyihalar & Ustalar"}
              breadcrumb={t.pages?.portfolio?.breadcrumb || "Loyihalar"}
              homeText={t.nav?.home || "Bosh sahifa"}
              onBackToHome={() => navigateToPage('home')}
            />
            <Portfolio
              currentLang={currentLang}
              t={t}
              items={portfolioList}
              teamMembers={teamList}
              onSelectMaster={(masterIdOrName) => {
                setActiveMasterId(masterIdOrName);
                const teamEl = document.getElementById('team');
                if (teamEl) {
                  teamEl.scrollIntoView({ behavior: 'smooth' });
                }
              }}
            />
            <TeamSection
              t={t}
              currentLang={currentLang}
              teamMembers={teamList}
              portfolioList={portfolioList}
              activeMasterId={activeMasterId}
              onOpenLeadModalWithMaster={handleOpenMasterModal}
            />
          </div>
        )}

        {/* ═══ 5. BIZ HAQIMIZDA & FAQ PAGE ═══ */}
        {currentPage === 'about' && (
          <div className="animate-fadeIn">
            <PageBanner
              title={t.pages?.about?.title || "Biz Haqimizda & 10 Yil Rasmiy Kafolat"}
              subtitle={t.pages?.about?.subtitle || "Tunikabond Lider — O'zbekiston bo'ylab 6 yildan ortiq vaqt davomida yuqori sifatli fasad va tom yechimlarini yetkazib beruvchi yetakchi kompaniya."}
              badge={t.pages?.about?.badge || "Biz haqimizda"}
              breadcrumb={t.pages?.about?.breadcrumb || "Biz haqimizda"}
              homeText={t.nav?.home || "Bosh sahifa"}
              onBackToHome={() => navigateToPage('home')}
            />
            <WhyUs
              t={t}
            />
            <TrustAndReviews
              onOpenLeadModal={handleOpenLeadModal}
              t={t}
              currentLang={currentLang}
            />
            <Process
              t={t}
            />
            <FAQ
              currentLang={currentLang}
              t={t}
            />
          </div>
        )}

        {/* ═══ 6. ALOQA & USTAXONA PAGE ═══ */}
        {currentPage === 'contact' && (
          <div className="animate-fadeIn">
            <PageBanner
              title={t.pages?.contact?.title || "Bog'lanish & Ustaxona Manzili"}
              subtitle={t.pages?.contact?.subtitle || "Siz uchun to'xtovsiz xizmatdamiz! Savollaringiz bormi yoki bepul o'lchov kerakmi? Istalgan vaqtda murojaat qiling."}
              badge={t.pages?.contact?.badge || "24/7 Aloqa"}
              breadcrumb={t.pages?.contact?.breadcrumb || "Aloqa"}
              homeText={t.nav?.home || "Bosh sahifa"}
              onBackToHome={() => navigateToPage('home')}
            />
            <ContactSection
              t={t}
            />
          </div>
        )}

      </main>

      {/* Footer */}
      <Footer
        t={t}
        onNavigate={navigateToPage}
        onOpenAdmin={handleOpenAdmin}
      />

      {/* Product Detail Modal */}
      <ProductModal
        product={selectedProduct}
        currentLang={currentLang}
        t={t}
        onClose={() => setSelectedProduct(null)}
        onOrderProduct={handleOpenProductOrder}
      />

      {/* Lead / Order Modal */}
      <LeadModal
        isOpen={leadModalOpen}
        onClose={() => setLeadModalOpen(false)}
        initialData={leadModalData}
        t={t}
      />

      {/* Floating Call & Telegram Quick Action Buttons */}
      <QuickActions
        onOpenLeadModal={handleOpenLeadModal}
      />

      {/* Discreet Floating Admin Badge (Visible ONLY when admin is currently logged in) */}
      {currentUser && (
        <button
          type="button"
          onClick={handleOpenAdmin}
          className="fixed bottom-4 left-4 z-40 px-3.5 py-2 rounded-2xl bg-brand-surface/95 backdrop-blur-xl border border-brand-red/50 text-white text-xs font-bold shadow-2xl flex items-center gap-2 hover:scale-105 active:scale-95 transition-all group cursor-pointer"
          title="Boshqaruv panelini ochish"
        >
          <span className="w-2 h-2 rounded-full bg-brand-red animate-pulse" />
          <span className="text-brand-red font-black">TL Admin</span>
          <span className="text-[10px] text-slate-400 group-hover:text-white transition-colors">({currentUser.username})</span>
        </button>
      )}

    </div>
  );
}
