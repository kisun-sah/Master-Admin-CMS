import React, { useState, useEffect } from 'react';
import { api } from '../../lib/api.js';
import { useAuth } from '../../context/AuthContext.jsx';
import {
  FileText,
  Briefcase,
  BookOpen,
  Image as ImageIcon,
  FolderKanban,
  Package,
  Sparkles,
  Wand2,
  RefreshCw,
  Search,
  Activity,
  BarChart3,
  PieChart,
  ArrowUpRight,
} from 'lucide-react';
import { GlobalAiAssistantDock } from '../../components/common/GlobalAiAssistantDock.jsx';

export function DashboardView({ onNavigate, onOpenSearch }) {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [daysRange, setDaysRange] = useState(14);

  const fetchDashboard = async (days = daysRange) => {
    try {
      setLoading(true);
      const res = await api.get('/dashboard', { days });
      if (res.success) {
        setData(res.data);
      }
    } catch (err) {
      console.error('Failed to load dashboard metrics', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboard(daysRange);
  }, [daysRange]);

  if (loading && !data) {
    return (
      <div style={{ padding: '48px', textAlign: 'center', color: 'var(--text-muted)' }}>
        Loading live KBR Digital Solution CRM telemetry...
      </div>
    );
  }

  const summary = data?.summary || {};
  const geminiStatus = data?.geminiStatus || {};
  const analyticsSeries = data?.analyticsSeries || [];
  const topModules = data?.topModules || [];
  const totalRecords = data?.totalRecordsCount || 0;

  // Merge recent audit logs & recent AI activities cleanly
  const combinedActivities = [
    ...(data?.recentAiLogs || []).map((a) => ({
      id: `ai-${a._id}`,
      title: `AI ${a.operation.replace(/_/g, ' ')} (${a.targetModule})`,
      subtitle: a.promptSummary || a.modelUsed || 'Gemini operation',
      badge: a.approvalStatus === 'pending' ? 'Pending' : a.executionStatus || 'AI',
      timestamp: a.createdAt,
      route: 'ai-activity',
    })),
    ...(data?.recentAuditLogs || []).map((log) => ({
      id: `audit-${log._id}`,
      title: log.action,
      subtitle: `${log.actorEmail || 'System'} · ${log.resourceType || 'CRM'}`,
      badge: log.status === 'failure' ? 'Failed' : 'Logged',
      timestamp: log.createdAt,
      route: 'audit',
    })),
  ]
    .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
    .slice(0, 6);

  // Build real dynamic SVG chart coordinates from backend analyticsSeries
  const maxVal = Math.max(
    1,
    ...analyticsSeries.map((pt) => Math.max(pt.crmEvents || 0, pt.aiActions || 0))
  );
  const chartWidth = 560;
  const chartHeight = 165;
  const stepX = analyticsSeries.length > 1 ? chartWidth / (analyticsSeries.length - 1) : chartWidth;

  const buildPath = (field) =>
    analyticsSeries
      .map((pt, i) => {
        const x = Math.round(i * stepX);
        const y = Math.round(chartHeight - 16 - ((pt[field] || 0) / maxVal) * (chartHeight - 36));
        return `${i === 0 ? 'M' : 'L'} ${x} ${y}`;
      })
      .join(' ');

  const crmPath = analyticsSeries.length ? buildPath('crmEvents') : 'M 0 150 L 560 150';
  const aiPath = analyticsSeries.length ? buildPath('aiActions') : 'M 0 150 L 560 150';
  const crmArea = analyticsSeries.length ? `${crmPath} L ${chartWidth} ${chartHeight} L 0 ${chartHeight} Z` : '';

  // Compute SVG donut dash segments for Top Modules
  const radius = 44;
  const circumference = 2 * Math.PI * radius;
  let cumulativeOffset = 0;

  const kpiCards = [
    {
      label: 'Total Projects',
      value: summary.projects?.total || 0,
      subtext: `${summary.projects?.published || 0} live · ${summary.projects?.draft || 0} drafts`,
      icon: FolderKanban,
      accentBg: 'rgba(59, 102, 212, 0.12)',
      accentColor: '#3B66D4',
      route: 'projects',
    },
    {
      label: 'Total Products',
      value: summary.products?.total || 0,
      subtext: `${summary.products?.published || 0} live · ${summary.products?.draft || 0} drafts`,
      icon: Package,
      accentBg: 'rgba(16, 185, 129, 0.12)',
      accentColor: '#10B981',
      route: 'products',
    },
    {
      label: 'Total Blogs',
      value: summary.blogs?.total || 0,
      subtext: `${summary.blogs?.published || 0} published · ${summary.blogs?.draft || 0} drafts`,
      icon: BookOpen,
      accentBg: 'rgba(124, 58, 237, 0.12)',
      accentColor: '#7C3AED',
      route: 'blogs',
    },
    {
      label: 'Total Services',
      value: summary.services?.total || 0,
      subtext: `${summary.services?.active || 0} active · ${summary.overallContent?.published || 0} total live items`,
      icon: Briefcase,
      accentBg: 'rgba(245, 158, 11, 0.12)',
      accentColor: '#D97706',
      route: 'services',
    },
  ];

  const quickAiActions = [
    { label: 'Create Project', sub: 'with AI', icon: FolderKanban, color: '#3B66D4', bg: 'rgba(59,102,212,0.1)', route: 'ai-generator' },
    { label: 'Create Product', sub: 'with AI', icon: Package, color: '#10B981', bg: 'rgba(16,185,129,0.1)', route: 'ai-generator' },
    { label: 'Write Blog', sub: 'with AI', icon: BookOpen, color: '#7C3AED', bg: 'rgba(124,58,237,0.1)', route: 'blogs' },
    { label: 'Create Service', sub: 'with AI', icon: Briefcase, color: '#D97706', bg: 'rgba(245,158,11,0.1)', route: 'ai-generator' },
    { label: 'Generate Page', sub: 'with AI', icon: FileText, color: '#0284C7', bg: 'rgba(2,132,199,0.1)', route: 'ai-generator' },
    { label: 'Analyze Media', sub: 'with AI', icon: ImageIcon, color: '#EC4899', bg: 'rgba(236,72,153,0.1)', route: 'ai-media' },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* Main Split: Left Dashboard Content + Right Inline AI Assistant Panel on Large Screens */}
      <div
        className="dashboard-ai-split"
        style={{
          display: 'grid',
          gridTemplateColumns: 'minmax(0, 1fr) 340px',
          gap: '20px',
          alignItems: 'start',
        }}
      >
        {/* Left Main Analytics & Workspace Column */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', minWidth: 0 }}>
          {/* Welcome Banner */}
          <div
            className="card"
            style={{
              padding: '22px 24px',
              background:
                'linear-gradient(120deg, var(--surface) 0%, var(--primary-light) 100%)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: '16px',
            }}
          >
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                <h1 style={{ fontSize: '22px', fontWeight: 700, color: 'var(--text-main)' }}>
                  Welcome back, {user?.displayName || 'Administrator'}!
                </h1>
                <span
                  className={`badge ${geminiStatus.configured ? 'badge-success' : 'badge-warning'}`}
                  style={{ fontSize: '11.5px' }}
                >
                  <Sparkles size={12} />
                  {geminiStatus.configured
                    ? `Gemini Connected (${geminiStatus.defaultModel})`
                    : 'Gemini Not Configured'}
                </span>
              </div>
              <p style={{ fontSize: '13.5px', color: 'var(--text-muted)', marginTop: '4px' }}>
                KBR Digital Solution AI-First CRM · {summary.overallContent?.published || 0} published &{' '}
                {summary.overallContent?.draft || 0} draft items across your CMS.
              </p>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
              <button type="button" className="btn btn-secondary btn-sm" onClick={onOpenSearch}>
                <Search size={14} /> Global Search
              </button>
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => fetchDashboard(daysRange)}>
                <RefreshCw size={14} /> Refresh
              </button>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                style={{ background: 'linear-gradient(135deg, #3B66D4, #7C3AED)', borderColor: 'transparent' }}
                onClick={() => onNavigate('ai-studio')}
              >
                <Wand2 size={14} /> Open AI Studio
              </button>
            </div>
          </div>

          {/* 4 Primary KPI Cards */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))',
              gap: '16px',
            }}
          >
            {kpiCards.map((card) => {
              const Icon = card.icon;
              return (
                <div
                  key={card.label}
                  className="card"
                  onClick={() => onNavigate(card.route)}
                  style={{ padding: '18px', cursor: 'pointer', transition: 'transform 0.15s ease' }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontSize: '12.5px', fontWeight: 600, color: 'var(--text-muted)' }}>
                      {card.label}
                    </span>
                    <div
                      style={{
                        width: '34px',
                        height: '34px',
                        borderRadius: '8px',
                        background: card.accentBg,
                        color: card.accentColor,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <Icon size={17} />
                    </div>
                  </div>
                  <div style={{ fontSize: '28px', fontWeight: 700, color: 'var(--text-main)', margin: '8px 0 4px' }}>
                    {card.value}
                  </div>
                  <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>{card.subtext}</div>
                </div>
              );
            })}
          </div>

          {/* Analytics Overview + Quick AI Actions */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
              gap: '20px',
            }}
          >
            {/* Real Backend Analytics Overview Chart */}
            <div className="card">
              <div className="card-header">
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <BarChart3 size={17} color="var(--primary)" />
                  <div>
                    <h2 className="card-title">Analytics Overview</h2>
                    <div style={{ fontSize: '11.5px', color: 'var(--text-muted)' }}>
                      Live CRM operations & AI tasks ({daysRange} days)
                    </div>
                  </div>
                </div>

                <select
                  className="form-control"
                  style={{ width: 'auto', padding: '4px 10px', fontSize: '12px' }}
                  value={daysRange}
                  onChange={(e) => setDaysRange(Number(e.target.value))}
                  aria-label="Analytics date range"
                >
                  <option value={7}>Last 7 Days</option>
                  <option value={14}>Last 14 Days</option>
                  <option value={30}>Last 30 Days</option>
                </select>
              </div>

              <div className="card-body" style={{ padding: '16px 18px' }}>
                <svg viewBox={`0 0 ${chartWidth} ${chartHeight}`} style={{ width: '100%', height: '165px' }}>
                  <defs>
                    <linearGradient id="kbrAreaGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#3B66D4" stopOpacity="0.28" />
                      <stop offset="100%" stopColor="#3B66D4" stopOpacity="0.0" />
                    </linearGradient>
                  </defs>
                  <line x1="0" y1="35" x2={chartWidth} y2="35" stroke="var(--border)" strokeWidth="1" />
                  <line x1="0" y1="85" x2={chartWidth} y2="85" stroke="var(--border)" strokeWidth="1" />
                  <line x1="0" y1="135" x2={chartWidth} y2="135" stroke="var(--border)" strokeWidth="1" />
                  {crmArea && <path d={crmArea} fill="url(#kbrAreaGrad)" />}
                  <path d={crmPath} fill="none" stroke="#3B66D4" strokeWidth="2.5" />
                  <path d={aiPath} fill="none" stroke="#10B981" strokeWidth="2" strokeDasharray="4 3" />
                </svg>

                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    marginTop: '8px',
                    fontSize: '11.5px',
                    color: 'var(--text-muted)',
                  }}
                >
                  <span>{analyticsSeries[0]?.label || ''}</span>
                  <div style={{ display: 'flex', gap: '14px' }}>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                      <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#3B66D4' }} />
                      CRM Events ({summary.recentActivityEvents || 0} / 7d)
                    </span>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                      <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#10B981' }} />
                      AI Actions
                    </span>
                  </div>
                  <span>{analyticsSeries[analyticsSeries.length - 1]?.label || 'Today'}</span>
                </div>
              </div>
            </div>

            {/* Quick AI Actions */}
            <div className="card">
              <div className="card-header">
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <Sparkles size={17} color="#7C3AED" />
                  <h2 className="card-title">Quick AI Actions</h2>
                </div>
                <span className="badge badge-info">Gemini</span>
              </div>
              <div
                className="card-body"
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
                  gap: '10px',
                }}
              >
                {quickAiActions.map((qa) => {
                  const Icon = qa.icon;
                  return (
                    <button
                      key={qa.label}
                      type="button"
                      onClick={() => onNavigate(qa.route)}
                      style={{
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '6px',
                        padding: '14px 8px',
                        borderRadius: 'var(--radius-md)',
                        border: '1px solid var(--border)',
                        background: qa.bg,
                        cursor: 'pointer',
                        textAlign: 'center',
                        transition: 'transform 0.14s ease',
                      }}
                    >
                      <Icon size={18} color={qa.color} />
                      <div style={{ fontSize: '12px', fontWeight: 700, color: 'var(--text-main)' }}>
                        {qa.label}
                      </div>
                      <div style={{ fontSize: '10.5px', color: qa.color, fontWeight: 600 }}>{qa.sub}</div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Recent Activities & Top Modules */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))',
              gap: '20px',
            }}
          >
            {/* Recent Activities */}
            <div className="card">
              <div className="card-header">
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <Activity size={17} color="var(--primary)" />
                  <h2 className="card-title">Recent Activities</h2>
                </div>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => onNavigate('audit')}
                >
                  View All <ArrowUpRight size={13} />
                </button>
              </div>
              <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {combinedActivities.length === 0 ? (
                  <div style={{ fontSize: '13px', color: 'var(--text-muted)', padding: '16px 0', textAlign: 'center' }}>
                    No recent activity recorded yet.
                  </div>
                ) : (
                  combinedActivities.map((act) => (
                    <div
                      key={act.id}
                      onClick={() => onNavigate(act.route)}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '10px',
                        padding: '10px 12px',
                        borderRadius: 'var(--radius-sm)',
                        background: 'var(--bg-canvas)',
                        border: '1px solid var(--border)',
                        cursor: 'pointer',
                      }}
                    >
                      <div style={{ minWidth: 0 }}>
                        <div
                          style={{
                            fontSize: '13px',
                            fontWeight: 600,
                            color: 'var(--text-main)',
                            whiteSpace: 'nowrap',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                          }}
                        >
                          {act.title}
                        </div>
                        <div
                          style={{
                            fontSize: '11.5px',
                            color: 'var(--text-muted)',
                            whiteSpace: 'nowrap',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                          }}
                        >
                          {act.subtitle}
                        </div>
                      </div>
                      <span className="badge badge-neutral" style={{ flexShrink: 0 }}>
                        {act.badge}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Top Modules Breakdown */}
            <div className="card">
              <div className="card-header">
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <PieChart size={17} color="#7C3AED" />
                  <h2 className="card-title">Top Modules</h2>
                </div>
                <span className="badge badge-neutral">{totalRecords} Records</span>
              </div>
              <div className="card-body" style={{ display: 'flex', alignItems: 'center', gap: '20px', flexWrap: 'wrap' }}>
                <svg width="116" height="116" viewBox="0 0 116 116" style={{ flexShrink: 0 }}>
                  {topModules.map((mod) => {
                    const segLength = (mod.percentage / 100) * circumference;
                    const dashArray = `${segLength} ${circumference - segLength}`;
                    const dashOffset = -cumulativeOffset;
                    cumulativeOffset += segLength;
                    return (
                      <circle
                        key={mod.key}
                        cx="58"
                        cy="58"
                        r={radius}
                        fill="transparent"
                        stroke={mod.color}
                        strokeWidth="16"
                        strokeDasharray={dashArray}
                        strokeDashoffset={dashOffset}
                        transform="rotate(-90 58 58)"
                      />
                    );
                  })}
                  <text
                    x="58"
                    y="55"
                    textAnchor="middle"
                    fill="var(--text-main)"
                    fontSize="16"
                    fontWeight="700"
                  >
                    {totalRecords}
                  </text>
                  <text
                    x="58"
                    y="70"
                    textAnchor="middle"
                    fill="var(--text-muted)"
                    fontSize="9.5"
                  >
                    Total Items
                  </text>
                </svg>

                <div style={{ flex: 1, minWidth: '150px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {topModules.map((mod) => (
                    <button
                      key={mod.key}
                      type="button"
                      onClick={() => onNavigate(mod.route)}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        background: 'transparent',
                        border: 'none',
                        padding: '2px 0',
                        cursor: 'pointer',
                        fontSize: '12.5px',
                        color: 'var(--text-main)',
                      }}
                    >
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                        <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: mod.color }} />
                        <span>{mod.label}</span>
                      </span>
                      <span style={{ fontWeight: 600, color: 'var(--text-muted)' }}>
                        {mod.count} ({mod.percentage}%)
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right Embedded Live AI Assistant Panel */}
        <div className="dashboard-ai-inline-col">
          <GlobalAiAssistantDock inline isOpen onNavigate={onNavigate} />
        </div>
      </div>
    </div>
  );
}
