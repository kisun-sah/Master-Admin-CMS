import React, { useState, useEffect, useMemo } from 'react';
import {
  LayoutDashboard,
  FileText,
  Briefcase,
  BookOpen,
  Image as ImageIcon,
  Sliders,
  MessageSquareQuote,
  Users,
  Building,
  HelpCircle,
  BellRing,
  Inbox,
  Settings,
  Compass,
  Search,
  ShieldCheck,
  Activity,
  History,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  LogOut,
  GraduationCap,
  FileCheck,
  Camera,
  Layers,
  Package,
  FolderPlus,
  PackagePlus,
  Tag,
  Cpu,
  LayoutGrid,
  Sparkles,
  Bot,
  History as HistoryIcon,
  ExternalLink,
  ArrowRightLeft,
  BarChart3,
  Wrench,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';
import { useSettings } from '../../context/SettingsContext.jsx';

const STORAGE_GROUPS_KEY = 'kbr_crm_sidebar_groups_v1';
const STORAGE_PARENTS_KEY = 'kbr_crm_sidebar_parents_v1';

export const NAVIGATION_SECTIONS = [
  {
    id: 'overview',
    title: 'OVERVIEW',
    items: [
      { id: 'dashboard', key: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, perm: 'dashboard:read' },
    ],
  },
  {
    id: 'ai-workspace',
    title: 'AI WORKSPACE',
    badge: 'AI',
    items: [
      { id: 'ai-studio', key: 'ai-studio', label: 'AI Studio', icon: Sparkles, perm: 'dashboard:read' },
      { id: 'ai-assistant', key: 'ai-assistant', label: 'AI Assistant', icon: Bot, perm: 'dashboard:read' },
      { id: 'ai-activity', key: 'ai-activity', label: 'AI Activity', icon: HistoryIcon, perm: 'dashboard:read' },
      { id: 'ai-settings', key: 'ai-settings', label: 'AI Settings', icon: Settings, perm: 'settings:read' },
    ],
  },
  {
    id: 'website-management',
    title: 'WEBSITE MANAGEMENT',
    items: [
      { id: 'settings', key: 'settings', label: 'Site Settings', icon: Settings, perm: 'settings:read' },
      { id: 'navigation', key: 'navigation', label: 'Navigation', icon: Compass, perm: 'menus:read' },
      { id: 'pages', key: 'pages', label: 'Pages', icon: FileText, perm: 'pages:read' },
      { id: 'sliders', key: 'sliders', label: 'Sliders', icon: Sliders, perm: 'sliders:read' },
      { id: 'popups', key: 'popups', label: 'Popups', icon: BellRing, perm: 'popups:read' },
    ],
  },
  {
    id: 'content-management',
    title: 'CONTENT MANAGEMENT',
    items: [
      {
        id: 'projects-submenu',
        key: 'projects',
        label: 'Projects',
        icon: LayoutGrid,
        perm: 'services:read',
        submenus: [
          { key: 'projects', label: 'All Projects', icon: LayoutGrid, perm: 'services:read' },
          { key: 'projects/create', label: 'Create Project', icon: FolderPlus, perm: 'services:create' },
        ],
      },
      {
        id: 'products-submenu',
        key: 'products',
        label: 'Products',
        icon: Package,
        perm: 'services:read',
        submenus: [
          { key: 'products', label: 'All Products', icon: Package, perm: 'services:read' },
          { key: 'products/create', label: 'Create Product', icon: PackagePlus, perm: 'services:create' },
        ],
      },
      { id: 'services', key: 'services', label: 'Services', icon: Briefcase, perm: 'services:read' },
      { id: 'blogs', key: 'blogs', label: 'Blogs & Articles', icon: BookOpen, perm: 'blogs:read' },
      { id: 'projects-products-categories', key: 'projects-products-categories', label: 'Categories', icon: Tag, perm: 'services:read' },
      { id: 'projects-products-technologies', key: 'projects-products-technologies', label: 'Technologies', icon: Cpu, perm: 'services:read' },
    ],
  },
  {
    id: 'media-brand',
    title: 'MEDIA & BRAND',
    items: [
      { id: 'media', key: 'media', label: 'Media Library', icon: ImageIcon, perm: 'media:read' },
      { id: 'gallery', key: 'gallery', label: 'Organization Gallery', icon: Camera, perm: 'gallery:read' },
      { id: 'testimonials', key: 'testimonials', label: 'Testimonials', icon: MessageSquareQuote, perm: 'testimonials:read' },
      { id: 'team', key: 'team', label: 'Team Members', icon: Users, perm: 'team:read' },
      { id: 'partners', key: 'partners', label: 'Partners', icon: Building, perm: 'partners:read' },
    ],
  },
  {
    id: 'engagement',
    title: 'ENGAGEMENT',
    items: [
      { id: 'faqs', key: 'faqs', label: 'FAQs', icon: HelpCircle, perm: 'faqs:read' },
      { id: 'contacts', key: 'contacts', label: 'Inquiries & Contacts', icon: Inbox, perm: 'contacts:read' },
    ],
  },
  {
    id: 'recruitment',
    title: 'RECRUITMENT',
    items: [
      { id: 'careers', key: 'careers', label: 'Jobs', icon: GraduationCap, perm: 'careers:read' },
      { id: 'jobapplications', key: 'jobapplications', label: 'Applications', icon: FileCheck, perm: 'jobapplications:read' },
    ],
  },
  {
    id: 'seo-marketing',
    title: 'SEO & MARKETING',
    items: [
      { id: 'seo', key: 'seo', label: 'SEO Management', icon: Search, perm: 'seo:read' },
      { id: 'seo-redirects', key: 'seo-redirects', label: 'Redirects', icon: ArrowRightLeft, perm: 'seo:read' },
      { id: 'seo-analytics', key: 'seo-analytics', label: 'Analytics', icon: BarChart3, perm: 'seo:read' },
    ],
  },
  {
    id: 'system-governance',
    title: 'SYSTEM & GOVERNANCE',
    items: [
      { id: 'users', key: 'users', label: 'Users & Roles', icon: ShieldCheck, perm: 'users:read' },
      { id: 'audit', key: 'audit', label: 'Audit Logs', icon: History, perm: 'audit:read' },
      { id: 'system', key: 'system', label: 'System Health', icon: Activity, perm: 'system:read' },
      { id: 'content-pillars', key: 'content-pillars', label: 'System Settings', icon: Wrench, perm: 'settings:read' },
    ],
  },
];

export function resolvePublicWebsiteUrl(settings) {
  const configured = (settings?.seoDefaults?.siteUrl || settings?.seoDefaults?.canonicalBase || '').trim();
  if (configured && !/^https?:\/\/example\.com\/?$/i.test(configured)) {
    return configured.startsWith('http') ? configured : `https://${configured}`;
  }
  return typeof window !== 'undefined' ? `${window.location.origin}/` : '/';
}

function readStoredMap(storageKey, fallback) {
  try {
    const raw = localStorage.getItem(storageKey);
    if (raw) return JSON.parse(raw);
  } catch {}
  return fallback;
}

export function Sidebar({
  currentRoute,
  onNavigate,
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
}) {
  const { user, logout, hasPermission } = useAuth();
  const { settings } = useSettings();
  const [logoFailed, setLogoFailed] = useState(false);
  const [navFilter, setNavFilter] = useState('');

  const [expandedGroups, setExpandedGroups] = useState(() =>
    readStoredMap(STORAGE_GROUPS_KEY, {
      overview: true,
      'ai-workspace': true,
      'website-management': true,
      'content-management': true,
      'media-brand': false,
      engagement: false,
      recruitment: false,
      'seo-marketing': false,
      'system-governance': false,
    })
  );

  const [expandedSubmenus, setExpandedSubmenus] = useState(() =>
    readStoredMap(STORAGE_PARENTS_KEY, {
      'projects-submenu': false,
      'products-submenu': false,
    })
  );

  const normalizedRoute = useMemo(() => {
    const clean = (currentRoute || 'dashboard').toLowerCase();
    if (clean === 'projects-products' || clean === 'projects-products-new-project') return 'projects';
    if (clean === 'projects-products-new-product') return 'products';
    return clean;
  }, [currentRoute]);

  useEffect(() => {
    setLogoFailed(false);
  }, [settings?.logo, settings?.favicon]);

  // Automatically ensure active group & parent submenu are expanded on navigation
  useEffect(() => {
    NAVIGATION_SECTIONS.forEach((section) => {
      const hasMatch = section.items.some((item) => {
        if (item.key === normalizedRoute || normalizedRoute.startsWith(`${item.key}/`)) return true;
        if (item.submenus) {
          return item.submenus.some((sub) => sub.key === normalizedRoute);
        }
        return false;
      });
      if (hasMatch) {
        setExpandedGroups((prev) => {
          if (prev[section.id]) return prev;
          const next = { ...prev, [section.id]: true };
          try { localStorage.setItem(STORAGE_GROUPS_KEY, JSON.stringify(next)); } catch {}
          return next;
        });
        section.items.forEach((item) => {
          if (item.submenus?.some((sub) => sub.key === normalizedRoute || normalizedRoute.startsWith(`${item.key}/`))) {
            setExpandedSubmenus((prev) => {
              if (prev[item.id]) return prev;
              const next = { ...prev, [item.id]: true };
              try { localStorage.setItem(STORAGE_PARENTS_KEY, JSON.stringify(next)); } catch {}
              return next;
            });
          }
        });
      }
    });
  }, [normalizedRoute]);

  const toggleGroup = (groupId) => {
    setExpandedGroups((prev) => {
      const next = { ...prev, [groupId]: !prev[groupId] };
      try { localStorage.setItem(STORAGE_GROUPS_KEY, JSON.stringify(next)); } catch {}
      return next;
    });
  };

  const toggleSubmenu = (itemId) => {
    if (collapsed && onToggleCollapse) onToggleCollapse();
    setExpandedSubmenus((prev) => {
      const next = { ...prev, [itemId]: !prev[itemId] };
      try { localStorage.setItem(STORAGE_PARENTS_KEY, JSON.stringify(next)); } catch {}
      return next;
    });
  };

  const handleSelectRoute = (key) => {
    if (onCloseMobile) onCloseMobile();
    onNavigate(key);
  };

  const publicWebsiteUrl = resolvePublicWebsiteUrl(settings);
  const query = navFilter.trim().toLowerCase();

  return (
    <aside
      className={`sidebar ${collapsed ? 'collapsed' : ''} ${mobileOpen ? 'mobile-open' : ''}`}
      style={{
        width: collapsed ? 'var(--sidebar-collapsed-width)' : 'var(--sidebar-width)',
      }}
    >
      {/* Brand Header */}
      <div className="sidebar-header">
        {!collapsed ? (
          <div className="brand-title" style={{ overflow: 'hidden' }}>
            {settings?.logo && !logoFailed ? (
              <img
                src={settings.logo}
                alt={settings?.siteName || 'KBR Digital Solution'}
                style={{
                  maxHeight: '30px',
                  maxWidth: '110px',
                  objectFit: 'contain',
                  borderRadius: '4px',
                  display: 'block',
                }}
                onError={() => setLogoFailed(true)}
              />
            ) : (
              <div className="brand-badge">
                {settings?.siteName ? settings.siteName.trim().charAt(0).toUpperCase() : 'K'}
              </div>
            )}
            <span
              style={{
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                maxWidth: '126px',
              }}
              title={settings?.siteName || 'KBR Digital Solution'}
            >
              {settings?.siteName || 'KBR Digital'}
            </span>
          </div>
        ) : (
          <div className="brand-badge" style={{ margin: '0 auto' }}>
            {settings?.siteName ? settings.siteName.trim().charAt(0).toUpperCase() : 'K'}
          </div>
        )}

        <button
          type="button"
          className="btn-icon"
          onClick={onToggleCollapse}
          title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {collapsed ? <ChevronRight size={17} /> : <ChevronLeft size={17} />}
        </button>
      </div>

      {/* Sidebar Search Filter */}
      {!collapsed && (
        <div className="sidebar-search-box">
          <div className="sidebar-search-input-wrap">
            <Search size={14} color="#64748B" style={{ flexShrink: 0 }} />
            <input
              type="text"
              className="sidebar-search-input"
              placeholder="Filter menu..."
              value={navFilter}
              onChange={(e) => setNavFilter(e.target.value)}
              aria-label="Filter navigation menu"
            />
          </div>
        </div>
      )}

      {/* Independent Scrollable Navigation */}
      <nav className="sidebar-nav" aria-label="Primary CRM Navigation">
        {NAVIGATION_SECTIONS.map((section) => {
          const permittedItems = section.items
            .map((item) => {
              if (!item.submenus) return item;
              const allowedSubs = item.submenus.filter((s) => !s.perm || hasPermission(s.perm));
              return { ...item, submenus: allowedSubs };
            })
            .filter((item) => {
              if (item.submenus && item.submenus.length === 0) return false;
              if (item.perm && !hasPermission(item.perm)) return false;
              if (!query) return true;
              const labelMatches = item.label.toLowerCase().includes(query);
              const subMatches = item.submenus?.some((s) => s.label.toLowerCase().includes(query));
              return labelMatches || subMatches;
            });

          if (permittedItems.length === 0) return null;

          const isGroupExpanded = query ? true : expandedGroups[section.id] !== false;

          return (
            <div key={section.id} className="nav-group-section">
              {!collapsed && (
                <button
                  type="button"
                  className="nav-group-header-btn"
                  onClick={() => toggleGroup(section.id)}
                  aria-expanded={isGroupExpanded}
                >
                  <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <span>{section.title}</span>
                    {section.badge && <span className="nav-ai-pill">{section.badge}</span>}
                  </span>
                  <ChevronDown
                    size={13}
                    style={{
                      transform: isGroupExpanded ? 'rotate(180deg)' : 'rotate(0deg)',
                      transition: 'transform 0.18s ease',
                    }}
                  />
                </button>
              )}

              {(collapsed || isGroupExpanded) &&
                permittedItems.map((item) => {
                  const Icon = item.icon;
                  const isActive =
                    normalizedRoute === item.key ||
                    (item.key !== 'dashboard' &&
                      item.key !== 'seo' &&
                      normalizedRoute.startsWith(`${item.key}/`));

                  if (item.submenus && !collapsed) {
                    const isSubOpen = query ? true : !!expandedSubmenus[item.id];
                    const hasActiveSub = item.submenus.some((s) => s.key === normalizedRoute) || isActive;

                    return (
                      <div key={item.id}>
                        <button
                          type="button"
                          className={`nav-parent-btn ${isSubOpen ? 'expanded' : ''} ${
                            hasActiveSub ? 'active-parent' : ''
                          }`}
                          onClick={() => toggleSubmenu(item.id)}
                          aria-expanded={isSubOpen}
                        >
                          <Icon size={17} className="parent-icon" />
                          <span style={{ flex: 1 }}>{item.label}</span>
                          <ChevronDown size={14} className={`parent-chevron ${isSubOpen ? 'rotated' : ''}`} />
                        </button>

                        <div className={`nav-submenu-wrapper ${isSubOpen ? 'expanded' : ''}`}>
                          <div className="nav-submenu-inner">
                            <ul className="nav-submenu-list">
                              {item.submenus.map((sub) => {
                                const SubIcon = sub.icon;
                                const isSubActive = normalizedRoute === sub.key;
                                return (
                                  <li key={sub.key}>
                                    <button
                                      type="button"
                                      className={`nav-subitem-btn ${isSubActive ? 'active' : ''}`}
                                      onClick={() => handleSelectRoute(sub.key)}
                                      aria-current={isSubActive ? 'page' : undefined}
                                    >
                                      <SubIcon size={14} style={{ flexShrink: 0 }} />
                                      <span>{sub.label}</span>
                                    </button>
                                  </li>
                                );
                              })}
                            </ul>
                          </div>
                        </div>
                      </div>
                    );
                  }

                  return (
                    <button
                      type="button"
                      key={item.id}
                      className={`nav-item ${isActive ? 'active' : ''}`}
                      onClick={() => handleSelectRoute(item.key)}
                      title={collapsed ? item.label : undefined}
                      aria-current={isActive ? 'page' : undefined}
                      style={{
                        justifyContent: collapsed ? 'center' : 'flex-start',
                        padding: collapsed ? '10px 0' : '8.5px 11px',
                      }}
                    >
                      <Icon size={17} style={{ flexShrink: 0 }} />
                      {!collapsed && (
                        <span
                          style={{
                            whiteSpace: 'nowrap',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                          }}
                        >
                          {item.label}
                        </span>
                      )}
                    </button>
                  );
                })}
            </div>
          );
        })}
      </nav>

      {/* Bottom Sticky Public Website CTA + Account Controls */}
      <div
        style={{
          borderTop: '1px solid var(--sidebar-border)',
          padding: collapsed ? '10px 8px' : '12px',
          display: 'flex',
          flexDirection: 'column',
          gap: '10px',
          background: 'rgba(0, 0, 0, 0.16)',
          flexShrink: 0,
        }}
      >
        <a
          href={publicWebsiteUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="sidebar-public-btn"
          title="View Public Website"
        >
          <ExternalLink size={15} style={{ flexShrink: 0 }} />
          {!collapsed && <span>View Public Website</span>}
        </a>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: collapsed ? 'center' : 'space-between',
            gap: '8px',
          }}
        >
          {!collapsed && user && (
            <div style={{ minWidth: 0 }}>
              <div
                style={{
                  fontSize: '12.5px',
                  fontWeight: 600,
                  color: '#FFFFFF',
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                }}
              >
                {user.displayName || 'Administrator'}
              </div>
              <div style={{ fontSize: '10.5px', color: 'var(--sidebar-muted)', textTransform: 'uppercase' }}>
                {user.role || 'Admin'}
              </div>
            </div>
          )}

          <button
            type="button"
            className="btn-icon"
            onClick={logout}
            title="Sign Out"
            aria-label="Sign Out"
            style={{ color: '#F87171' }}
          >
            <LogOut size={17} />
          </button>
        </div>
      </div>
    </aside>
  );
}
