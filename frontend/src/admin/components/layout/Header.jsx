import React, { useState, useEffect } from 'react';
import {
  Search,
  Shield,
  Menu,
  Bell,
  Sparkles,
  Bot,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';
import { useSettings } from '../../context/SettingsContext.jsx';
import { ThemeToggle } from '../common/ThemeToggle.jsx';
import { api } from '../../lib/api.js';

const ROUTE_TITLES = {
  dashboard: 'Dashboard Overview',
  'ai-studio': 'CRM AI Studio',
  'ai-assistant': 'AI Assistant',
  'ai-generator': 'AI Content Generator',
  'ai-intelligence': 'CRM Intelligence',
  'ai-media': 'Media Intelligence',
  'ai-activity': 'AI Activity & Approvals',
  'ai-settings': 'AI Settings & Policy',
  projects: 'Projects Management',
  'projects/create': 'Create Project',
  products: 'Products Management',
  'products/create': 'Create Product',
  'projects-products': 'All Projects & Products',
  'projects-products-new-project': 'Create Project',
  'projects-products-new-product': 'Create Product',
  'projects-products-categories': 'Categories',
  'projects-products-technologies': 'Technologies',
  pages: 'Pages',
  services: 'Services',
  blogs: 'Blogs & Articles',
  gallery: 'Organization Gallery',
  media: 'Media Library',
  sliders: 'Sliders & Banners',
  testimonials: 'Testimonials',
  team: 'Team Members',
  partners: 'Partners',
  faqs: 'FAQs',
  popups: 'Popups',
  careers: 'Jobs & Careers',
  jobapplications: 'Job Applications',
  contacts: 'Inquiries & Contacts',
  settings: 'Site Settings',
  'content-pillars': 'System Settings',
  navigation: 'Navigation Menus',
  seo: 'SEO Management',
  'seo-redirects': 'Redirects Engine',
  'seo-analytics': 'SEO Analytics & Health',
  users: 'Users & Roles',
  audit: 'Audit Logs',
  system: 'System Health',
};

export function Header({
  currentRoute,
  onNavigate,
  onOpenProfile,
  onToggleMobileSidebar,
  onOpenSearch,
  isAiDockOpen,
  onToggleAiDock,
}) {
  const { user } = useAuth();
  const { settings } = useSettings();
  const [aiStatus, setAiStatus] = useState(null);
  const [notifications, setNotifications] = useState([]);
  const [notifOpen, setNotifOpen] = useState(false);

  useEffect(() => {
    let active = true;
    const loadTelemetry = async () => {
      try {
        const res = await api.get('/dashboard');
        if (active && res.success) {
          setAiStatus(res.data?.geminiStatus || null);
          setNotifications(res.data?.notifications || []);
        }
      } catch {
        // Non-blocking header indicator
      }
    };
    loadTelemetry();
    return () => {
      active = false;
    };
  }, [currentRoute]);

  const cleanRoute = (currentRoute || 'dashboard').toLowerCase();
  const resolvedTitle =
    ROUTE_TITLES[cleanRoute] ||
    (cleanRoute.includes('/edit/') ? `Edit ${cleanRoute.split('/')[0]}` : 'Workspace');

  return (
    <header className="topbar">
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flex: 1, minWidth: 0 }}>
        <button
          type="button"
          className="mobile-menu-btn"
          onClick={onToggleMobileSidebar}
          title="Toggle Navigation Menu"
          aria-label="Toggle Navigation Menu"
        >
          <Menu size={20} />
        </button>

        {/* Global Search Bar Trigger */}
        <button
          type="button"
          onClick={onOpenSearch}
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '10px',
            padding: '7px 14px',
            borderRadius: 'var(--radius-full)',
            border: '1px solid var(--border)',
            background: 'var(--bg-canvas)',
            color: 'var(--text-muted)',
            fontSize: '13px',
            cursor: 'pointer',
            width: '100%',
            maxWidth: '300px',
          }}
        >
          <span style={{ display: 'flex', alignItems: 'center', gap: '8px', overflow: 'hidden' }}>
            <Search size={14} />
            <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              Search anything...
            </span>
          </span>
          <kbd
            style={{
              fontSize: '10.5px',
              padding: '1px 6px',
              borderRadius: '4px',
              background: 'var(--surface)',
              border: '1px solid var(--border)',
              color: 'var(--text-subtle)',
            }}
          >
            Ctrl+K
          </kbd>
        </button>

        <span
          style={{
            fontSize: '13px',
            fontWeight: 600,
            color: 'var(--text-main)',
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
          }}
          className="header-route-title"
        >
          {settings?.siteName ? `${settings.siteName} · ` : ''}
          {resolvedTitle}
        </span>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexShrink: 0 }}>
        {/* Gemini Status Badge */}
        {aiStatus && (
          <button
            type="button"
            onClick={() => onNavigate('ai-settings')}
            className={`badge ${aiStatus.configured ? 'badge-success' : 'badge-warning'}`}
            style={{ border: 'none', cursor: 'pointer', padding: '5px 10px' }}
            title={`Active Model: ${aiStatus.defaultModel}`}
          >
            <Sparkles size={12} />
            <span>{aiStatus.configured ? 'Gemini Connected' : 'Gemini Setup'}</span>
          </button>
        )}

        {/* Notifications Bell */}
        <div style={{ position: 'relative' }}>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => setNotifOpen((prev) => !prev)}
            style={{ position: 'relative', padding: '6px 9px' }}
            aria-label="CRM Notifications"
          >
            <Bell size={16} />
            {notifications.length > 0 && (
              <span
                style={{
                  position: 'absolute',
                  top: '-4px',
                  right: '-4px',
                  background: 'var(--danger)',
                  color: '#FFFFFF',
                  fontSize: '10px',
                  fontWeight: 700,
                  width: '17px',
                  height: '17px',
                  borderRadius: '50%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                {notifications.length}
              </span>
            )}
          </button>

          {notifOpen && (
            <div
              className="card"
              style={{
                position: 'absolute',
                right: 0,
                top: 'calc(100% + 8px)',
                width: '290px',
                zIndex: 180,
                boxShadow: 'var(--shadow-xl)',
              }}
            >
              <div className="card-header" style={{ padding: '10px 14px' }}>
                <span style={{ fontSize: '13px', fontWeight: 700 }}>Notifications</span>
              </div>
              <div style={{ padding: '8px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
                {notifications.length === 0 ? (
                  <div style={{ padding: '12px', fontSize: '12.5px', color: 'var(--text-muted)', textAlign: 'center' }}>
                    All caught up — no pending alerts.
                  </div>
                ) : (
                  notifications.map((n) => (
                    <button
                      key={n.id}
                      type="button"
                      className="btn btn-secondary btn-sm w-full"
                      style={{ justifyContent: 'flex-start', textAlign: 'left' }}
                      onClick={() => {
                        setNotifOpen(false);
                        onNavigate(n.route);
                      }}
                    >
                      {n.title}
                    </button>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        {/* AI Assistant Dock Toggle */}
        <button
          type="button"
          className={`btn btn-sm ${isAiDockOpen ? 'btn-primary' : 'btn-secondary'}`}
          onClick={onToggleAiDock}
          style={{
            background: isAiDockOpen
              ? 'linear-gradient(135deg, var(--ai-blue), var(--ai-violet))'
              : undefined,
            borderColor: isAiDockOpen ? 'transparent' : undefined,
          }}
        >
          <Bot size={15} />
          <span>AI Assistant</span>
        </button>

        {/* Theme Mode Switcher */}
        <ThemeToggle variant="segmented" />

        {/* Profile Pill */}
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={onOpenProfile}
          style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}
        >
          <div
            style={{
              width: '24px',
              height: '24px',
              borderRadius: '50%',
              background: 'linear-gradient(135deg, var(--ai-blue), var(--ai-violet))',
              color: '#FFFFFF',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '11px',
              fontWeight: 700,
            }}
          >
            {user?.displayName ? user.displayName.charAt(0).toUpperCase() : 'U'}
          </div>
          <span>{user?.displayName || 'Profile'}</span>
          <Shield size={12} color="var(--primary)" />
        </button>
      </div>
    </header>
  );
}
