import React, { useState, useEffect, Suspense, lazy } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Sidebar } from './Sidebar.jsx';
import { Header } from './Header.jsx';
import { ProfileModal } from '../common/ProfileModal.jsx';
import { AdminErrorBoundary } from '../common/AdminErrorBoundary.jsx';
import { GlobalSearchPalette } from '../common/GlobalSearchPalette.jsx';
import { GlobalAiAssistantDock } from '../common/GlobalAiAssistantDock.jsx';

// Route-level code splitting for Admin CMS feature modules
const DashboardView = lazy(() =>
  import('../../features/dashboard/DashboardView.jsx').then((m) => ({ default: m.DashboardView }))
);
const PagesView = lazy(() =>
  import('../../features/pages/PagesView.jsx').then((m) => ({ default: m.PagesView }))
);
const ServicesView = lazy(() =>
  import('../../features/services/ServicesView.jsx').then((m) => ({ default: m.ServicesView }))
);
const BlogsView = lazy(() =>
  import('../../features/blogs/BlogsView.jsx').then((m) => ({ default: m.BlogsView }))
);
const BlogFormView = lazy(() =>
  import('../../features/blogs/BlogFormView.jsx').then((m) => ({ default: m.BlogFormView }))
);
const ServiceFormView = lazy(() =>
  import('../../features/services/ServiceFormView.jsx').then((m) => ({ default: m.ServiceFormView }))
);
const PageFormView = lazy(() =>
  import('../../features/pages/PageFormView.jsx').then((m) => ({ default: m.PageFormView }))
);
const SliderFormView = lazy(() =>
  import('../../features/sliders/SliderFormView.jsx').then((m) => ({ default: m.SliderFormView }))
);
const PopupFormView = lazy(() =>
  import('../../features/popups/PopupFormView.jsx').then((m) => ({ default: m.PopupFormView }))
);
const GalleryFormView = lazy(() =>
  import('../../features/gallery/GalleryFormView.jsx').then((m) => ({ default: m.GalleryFormView }))
);
const CareerFormView = lazy(() =>
  import('../../features/careers/CareerFormView.jsx').then((m) => ({ default: m.CareerFormView }))
);
const MediaView = lazy(() =>
  import('../../features/media/MediaView.jsx').then((m) => ({ default: m.MediaView }))
);
const SlidersView = lazy(() =>
  import('../../features/sliders/SlidersView.jsx').then((m) => ({ default: m.SlidersView }))
);
const TestimonialsView = lazy(() =>
  import('../../features/testimonials/TestimonialsView.jsx').then((m) => ({ default: m.TestimonialsView }))
);
const TeamView = lazy(() =>
  import('../../features/team/TeamView.jsx').then((m) => ({ default: m.TeamView }))
);
const PartnersView = lazy(() =>
  import('../../features/partners/PartnersView.jsx').then((m) => ({ default: m.PartnersView }))
);
const FAQsView = lazy(() =>
  import('../../features/faqs/FAQsView.jsx').then((m) => ({ default: m.FAQsView }))
);
const PopupsView = lazy(() =>
  import('../../features/popups/PopupsView.jsx').then((m) => ({ default: m.PopupsView }))
);
const ContactsView = lazy(() =>
  import('../../features/contacts/ContactsView.jsx').then((m) => ({ default: m.ContactsView }))
);
const SettingsView = lazy(() =>
  import('../../features/settings/SettingsView.jsx').then((m) => ({ default: m.SettingsView }))
);
const NavigationView = lazy(() =>
  import('../../features/navigation/NavigationView.jsx').then((m) => ({ default: m.NavigationView }))
);
const SEOView = lazy(() =>
  import('../../features/seo/SEOView.jsx').then((m) => ({ default: m.SEOView }))
);
const UsersView = lazy(() =>
  import('../../features/users/UsersView.jsx').then((m) => ({ default: m.UsersView }))
);
const AuditView = lazy(() =>
  import('../../features/audit/AuditView.jsx').then((m) => ({ default: m.AuditView }))
);
const SystemView = lazy(() =>
  import('../../features/system/SystemView.jsx').then((m) => ({ default: m.SystemView }))
);
const CareersView = lazy(() =>
  import('../../features/careers/CareersView.jsx').then((m) => ({ default: m.CareersView }))
);
const JobApplicationsView = lazy(() =>
  import('../../features/jobapplications/JobApplicationsView.jsx').then((m) => ({ default: m.JobApplicationsView }))
);
const GalleryView = lazy(() =>
  import('../../features/gallery/GalleryView.jsx').then((m) => ({ default: m.GalleryView }))
);
const ProjectsProductsView = lazy(() =>
  import('../../features/portfolio/ProjectsProductsView.jsx').then((m) => ({ default: m.ProjectsProductsView }))
);
const ProjectProductFormView = lazy(() =>
  import('../../features/portfolio/ProjectProductFormView.jsx').then((m) => ({ default: m.ProjectProductFormView }))
);
const PortfolioCategoriesView = lazy(() =>
  import('../../features/portfolio/PortfolioCategoriesView.jsx').then((m) => ({ default: m.PortfolioCategoriesView }))
);
const TechnologiesView = lazy(() =>
  import('../../features/portfolio/TechnologiesView.jsx').then((m) => ({ default: m.TechnologiesView }))
);
const AiStudioView = lazy(() =>
  import('../../features/ai-studio/AiStudioView.jsx').then((m) => ({ default: m.AiStudioView }))
);

const VALID_ROUTES = new Set([
  'dashboard',
  'ai-studio',
  'ai-assistant',
  'ai-generator',
  'ai-intelligence',
  'ai-media',
  'ai-activity',
  'ai-settings',
  'projects',
  'products',
  'projects-products',
  'projects-products-new-project',
  'projects-products-new-product',
  'projects-products-categories',
  'projects-products-technologies',
  'settings',
  'content-pillars',
  'navigation',
  'sliders',
  'popups',
  'pages',
  'services',
  'blogs',
  'gallery',
  'media',
  'testimonials',
  'team',
  'partners',
  'faqs',
  'careers',
  'jobapplications',
  'contacts',
  'seo',
  'seo-redirects',
  'seo-analytics',
  'users',
  'audit',
  'system',
]);

const NESTED_MODULES = new Set([
  'projects',
  'products',
  'services',
  'blogs',
  'pages',
  'sliders',
  'popups',
  'gallery',
  'careers',
]);

export function getRouteFromLocation(location) {
  const segments = (location.pathname || '').split('/').filter(Boolean);
  const offset = segments[0] === 'admin' ? 1 : 0;
  const first = (segments[offset] || '').toLowerCase();
  const second = (segments[offset + 1] || '').toLowerCase();
  const third = segments[offset + 2] || '';

  if (NESTED_MODULES.has(first) && (second === 'create' || (second === 'edit' && third))) {
    return `${first}/${second}${third ? `/${third}` : ''}`;
  }

  if (first && VALID_ROUTES.has(first)) {
    return first;
  }

  if (location.hash && location.hash.length > 1) {
    const rawHash = location.hash.replace(/^#\/?/, '').split('?')[0].toLowerCase();
    const hashFirst = rawHash.split('/')[0];
    if (VALID_ROUTES.has(hashFirst)) return rawHash;
  }

  return 'dashboard';
}

function AdminViewFallback() {
  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '300px' }}>
      <div
        style={{
          width: '32px',
          height: '32px',
          border: '3px solid var(--border)',
          borderTopColor: 'var(--primary)',
          borderRadius: '50%',
          animation: 'spin 0.8s linear infinite',
        }}
      />
    </div>
  );
}

export function AppLayout() {
  const location = useLocation();
  const navigate = useNavigate();

  const currentRoute = getRouteFromLocation(location);
  const [selectedVacancyForApplications, setSelectedVacancyForApplications] = useState(null);
  const [editingPortfolioItem, setEditingPortfolioItem] = useState(null);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isAiDockOpen, setIsAiDockOpen] = useState(false);

  // Close mobile drawer on route changes
  useEffect(() => {
    setIsMobileOpen(false);
  }, [location.pathname, location.hash]);

  // Global Ctrl+K shortcut for Global Search Palette
  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const handleNavigate = (routeKey) => {
    setIsMobileOpen(false);
    const cleanKey = (routeKey || '').replace(/^\/?(admin\/)?/, '');
    navigate(`/${cleanKey}`);
  };

  const renderActiveView = () => {
    const [routeMod, routeAction, routeId] = currentRoute.split('/');

    if (routeMod === 'projects' && (routeAction === 'create' || (routeAction === 'edit' && routeId))) {
      return (
        <ProjectProductFormView
          initialItemType="project"
          editingItem={
            editingPortfolioItem?.itemType === 'project' && (!routeId || editingPortfolioItem._id === routeId)
              ? editingPortfolioItem
              : null
          }
          editId={routeAction === 'edit' ? routeId : null}
          onClearEditing={() => setEditingPortfolioItem(null)}
          onNavigate={handleNavigate}
        />
      );
    }
    if (routeMod === 'products' && (routeAction === 'create' || (routeAction === 'edit' && routeId))) {
      return (
        <ProjectProductFormView
          initialItemType="product"
          editingItem={
            editingPortfolioItem?.itemType === 'product' && (!routeId || editingPortfolioItem._id === routeId)
              ? editingPortfolioItem
              : null
          }
          editId={routeAction === 'edit' ? routeId : null}
          onClearEditing={() => setEditingPortfolioItem(null)}
          onNavigate={handleNavigate}
        />
      );
    }
    if (routeMod === 'blogs' && (routeAction === 'create' || (routeAction === 'edit' && routeId))) {
      return <BlogFormView editId={routeAction === 'edit' ? routeId : null} onNavigate={handleNavigate} />;
    }
    if (routeMod === 'services' && (routeAction === 'create' || (routeAction === 'edit' && routeId))) {
      return <ServiceFormView editId={routeAction === 'edit' ? routeId : null} onNavigate={handleNavigate} />;
    }
    if (routeMod === 'pages' && (routeAction === 'create' || (routeAction === 'edit' && routeId))) {
      return <PageFormView editId={routeAction === 'edit' ? routeId : null} onNavigate={handleNavigate} />;
    }
    if (routeMod === 'sliders' && (routeAction === 'create' || (routeAction === 'edit' && routeId))) {
      return <SliderFormView editId={routeAction === 'edit' ? routeId : null} onNavigate={handleNavigate} />;
    }
    if (routeMod === 'popups' && (routeAction === 'create' || (routeAction === 'edit' && routeId))) {
      return <PopupFormView editId={routeAction === 'edit' ? routeId : null} onNavigate={handleNavigate} />;
    }
    if (routeMod === 'gallery' && (routeAction === 'create' || (routeAction === 'edit' && routeId))) {
      return <GalleryFormView editId={routeAction === 'edit' ? routeId : null} onNavigate={handleNavigate} />;
    }
    if (routeMod === 'careers' && (routeAction === 'create' || (routeAction === 'edit' && routeId))) {
      return <CareerFormView editId={routeAction === 'edit' ? routeId : null} onNavigate={handleNavigate} />;
    }

    switch (currentRoute) {
      case 'dashboard':
        return <DashboardView onNavigate={handleNavigate} onOpenSearch={() => setIsSearchOpen(true)} />;
      case 'ai-studio':
      case 'ai-assistant':
      case 'ai-generator':
      case 'ai-intelligence':
      case 'ai-media':
      case 'ai-activity':
      case 'ai-settings':
        return <AiStudioView initialTab={currentRoute} onNavigate={handleNavigate} />;
      case 'projects':
        return (
          <ProjectsProductsView
            initialTypeFilter="project"
            onNavigate={handleNavigate}
            onEditItem={(item) => {
              setEditingPortfolioItem(item);
              handleNavigate(`${item.itemType === 'product' ? 'products' : 'projects'}/edit/${item._id}`);
            }}
          />
        );
      case 'products':
        return (
          <ProjectsProductsView
            initialTypeFilter="product"
            onNavigate={handleNavigate}
            onEditItem={(item) => {
              setEditingPortfolioItem(item);
              handleNavigate(`${item.itemType === 'product' ? 'products' : 'projects'}/edit/${item._id}`);
            }}
          />
        );
      case 'projects-products':
        return (
          <ProjectsProductsView
            initialTypeFilter="all"
            onNavigate={handleNavigate}
            onEditItem={(item) => {
              setEditingPortfolioItem(item);
              handleNavigate(`${item.itemType === 'product' ? 'products' : 'projects'}/edit/${item._id}`);
            }}
          />
        );
      case 'projects-products-new-project':
        return (
          <ProjectProductFormView
            initialItemType="project"
            editingItem={editingPortfolioItem?.itemType === 'project' ? editingPortfolioItem : null}
            onClearEditing={() => setEditingPortfolioItem(null)}
            onNavigate={handleNavigate}
          />
        );
      case 'projects-products-new-product':
        return (
          <ProjectProductFormView
            initialItemType="product"
            editingItem={editingPortfolioItem?.itemType === 'product' ? editingPortfolioItem : null}
            onClearEditing={() => setEditingPortfolioItem(null)}
            onNavigate={handleNavigate}
          />
        );
      case 'projects-products-categories':
        return <PortfolioCategoriesView onNavigate={handleNavigate} />;
      case 'projects-products-technologies':
        return <TechnologiesView onNavigate={handleNavigate} />;
      case 'pages':
        return <PagesView onNavigate={handleNavigate} />;
      case 'services':
        return <ServicesView onNavigate={handleNavigate} />;
      case 'blogs':
        return <BlogsView onNavigate={handleNavigate} />;
      case 'gallery':
        return <GalleryView onNavigate={handleNavigate} />;
      case 'careers':
        return (
          <CareersView
            onNavigate={handleNavigate}
            onNavigateToApplications={(vacId) => {
              setSelectedVacancyForApplications(vacId);
              handleNavigate('jobapplications');
            }}
          />
        );
      case 'jobapplications':
        return <JobApplicationsView initialVacancyId={selectedVacancyForApplications} />;
      case 'media':
        return <MediaView />;
      case 'sliders':
        return <SlidersView onNavigate={handleNavigate} />;
      case 'testimonials':
        return <TestimonialsView />;
      case 'team':
        return <TeamView />;
      case 'partners':
        return <PartnersView />;
      case 'faqs':
        return <FAQsView />;
      case 'popups':
        return <PopupsView onNavigate={handleNavigate} />;
      case 'contacts':
        return <ContactsView />;
      case 'settings':
        return <SettingsView initialTab="identity" />;
      case 'content-pillars':
        return <SettingsView initialTab="layout" />;
      case 'navigation':
        return <NavigationView />;
      case 'seo':
        return <SEOView initialTab="dashboard" onNavigate={handleNavigate} />;
      case 'seo-redirects':
        return <SEOView initialTab="redirects" onNavigate={handleNavigate} />;
      case 'seo-analytics':
        return <SEOView initialTab="audit" onNavigate={handleNavigate} />;
      case 'users':
        return <UsersView />;
      case 'audit':
        return <AuditView />;
      case 'system':
        return <SystemView />;
      default:
        return <DashboardView onNavigate={handleNavigate} onOpenSearch={() => setIsSearchOpen(true)} />;
    }
  };

  const [routeMod, routeAction, routeId] = currentRoute.split('/');
  const ROUTE_MODULE_MAP = {
    projects: 'project',
    products: 'product',
    services: 'service',
    blogs: 'blog',
    pages: 'page',
    sliders: 'slider',
    popups: 'popup',
    gallery: 'gallery',
    careers: 'career',
    faqs: 'faq',
    testimonials: 'testimonial',
    team: 'team',
    partners: 'partner',
    media: 'media',
    navigation: 'navigation',
  };
  const aiActiveContext = ROUTE_MODULE_MAP[routeMod]
    ? {
        moduleKey: ROUTE_MODULE_MAP[routeMod],
        recordId: routeAction === 'edit' && routeId ? routeId : '',
      }
    : null;

  return (
    <div className="app-layout">
      {isMobileOpen && (
        <div
          className="sidebar-mobile-backdrop"
          onClick={() => setIsMobileOpen(false)}
          aria-hidden="true"
        />
      )}

      <Sidebar
        currentRoute={currentRoute}
        onNavigate={handleNavigate}
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed(!sidebarCollapsed)}
        mobileOpen={isMobileOpen}
        onCloseMobile={() => setIsMobileOpen(false)}
      />

      <div className="main-wrapper">
        <Header
          currentRoute={currentRoute}
          onNavigate={handleNavigate}
          onOpenProfile={() => setIsProfileOpen(true)}
          onToggleMobileSidebar={() => setIsMobileOpen((prev) => !prev)}
          onOpenSearch={() => setIsSearchOpen(true)}
          isAiDockOpen={isAiDockOpen}
          onToggleAiDock={() => setIsAiDockOpen((prev) => !prev)}
        />

        <main className="page-content">
          <AdminErrorBoundary onReset={() => handleNavigate('dashboard')}>
            <Suspense fallback={<AdminViewFallback />}>{renderActiveView()}</Suspense>
          </AdminErrorBoundary>
        </main>
      </div>

      {/* Persistent Right-Hand Collapsible AI Assistant Panel */}
      <GlobalAiAssistantDock
        isOpen={isAiDockOpen}
        onClose={() => setIsAiDockOpen(false)}
        onNavigate={handleNavigate}
        activeContext={aiActiveContext}
      />

      <GlobalSearchPalette
        isOpen={isSearchOpen}
        onClose={() => setIsSearchOpen(false)}
        onNavigate={handleNavigate}
      />

      <ProfileModal isOpen={isProfileOpen} onClose={() => setIsProfileOpen(false)} />
    </div>
  );
}
