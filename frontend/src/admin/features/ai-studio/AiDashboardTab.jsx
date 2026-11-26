import React from 'react';
import {
  Sparkles,
  Bot,
  Wand2,
  Image as ImageIcon,
  BarChart3,
  ArrowRight,
  CheckCircle2,
  AlertTriangle,
  FolderKanban,
  Package,
  BookOpen,
  Layers,
  Clock,
} from 'lucide-react';
import { StatusBadge } from '../../components/ui/StatusBadge.jsx';

export function AiDashboardTab({ dashboardData, loading, onSwitchTab }) {
  const geminiStatus = dashboardData?.geminiStatus || {};
  const modules = dashboardData?.overview?.modules || {};
  const gaps = dashboardData?.overview?.metadataGaps || {};
  const recentActivities = dashboardData?.recentActivities || [];

  if (loading) {
    return (
      <div style={{ padding: '48px', textAlign: 'center', color: 'var(--text-muted)' }}>
        Loading CRM AI Studio metrics...
      </div>
    );
  }

  const totalGaps = Object.values(gaps).reduce((acc, n) => acc + (Number(n) || 0), 0);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* Hero Banner */}
      <div
        style={{
          borderRadius: 'var(--radius-lg)',
          padding: '28px',
          background: 'linear-gradient(125deg, #2563EB 0%, #4F46E5 55%, #7C3AED 100%)',
          color: '#FFFFFF',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '20px',
          boxShadow: '0 12px 28px -8px rgba(59, 102, 212, 0.45)',
        }}
      >
        <div style={{ maxWidth: '620px' }}>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', marginBottom: '10px' }}>
            <span
              style={{
                background: 'rgba(255,255,255,0.18)',
                padding: '4px 10px',
                borderRadius: '999px',
                fontSize: '12px',
                fontWeight: 600,
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
              }}
            >
              <Sparkles size={13} /> Powered by Google Gemini
            </span>
            <span
              style={{
                background: geminiStatus.configured ? 'rgba(34, 197, 94, 0.25)' : 'rgba(245, 158, 11, 0.28)',
                padding: '4px 10px',
                borderRadius: '999px',
                fontSize: '12px',
                fontWeight: 600,
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px',
              }}
            >
              {geminiStatus.configured ? <CheckCircle2 size={13} /> : <AlertTriangle size={13} />}
              {geminiStatus.configured ? `Connected (${geminiStatus.defaultModel})` : 'Server API Key Needed'}
            </span>
          </div>

          <h2 style={{ fontSize: '24px', fontWeight: 800, marginBottom: '6px', letterSpacing: '-0.02em' }}>
            Welcome to CRM AI Studio
          </h2>
          <p style={{ fontSize: '14px', color: 'rgba(255,255,255,0.88)', lineHeight: 1.55, marginBottom: '16px' }}>
            Analyze verified CRM metrics, inspect media assets for alt text and metadata, chat with your authorized workspace data, and draft schema-validated content with strict human approval controls.
          </p>

          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn"
              style={{ background: '#FFFFFF', color: '#1E3A8A', fontWeight: 700 }}
              onClick={() => onSwitchTab('ai-assistant')}
            >
              Start with AI <ArrowRight size={15} />
            </button>
            <button
              type="button"
              className="btn"
              style={{ background: 'rgba(255,255,255,0.16)', color: '#FFFFFF', border: '1px solid rgba(255,255,255,0.28)' }}
              onClick={() => onSwitchTab('ai-settings')}
            >
              Configure & Test Connection
            </button>
          </div>
        </div>
      </div>

      {/* 4 Quick Action Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '16px' }}>
        {[
          {
            tab: 'ai-assistant',
            title: 'AI Assistant',
            desc: 'Ask questions or attach media for multimodal analysis.',
            icon: Bot,
            accent: '#3B66D4',
            bg: '#EEF4FF',
          },
          {
            tab: 'ai-generator',
            title: 'Content Generator',
            desc: 'Prepare schema-aware Projects, Products, Blogs & Sliders.',
            icon: Wand2,
            accent: '#7C3AED',
            bg: '#F3E8FF',
          },
          {
            tab: 'ai-media',
            title: 'Media Intelligence',
            desc: 'Inspect library assets for alt text, titles & categories.',
            icon: ImageIcon,
            accent: '#0284C7',
            bg: '#E0F2FE',
          },
          {
            tab: 'ai-intelligence',
            title: 'CRM Intelligence',
            desc: 'Real-time authorized module stats & SEO gap insights.',
            icon: BarChart3,
            accent: '#16A34A',
            bg: '#DCFCE7',
          },
        ].map((card) => {
          const Icon = card.icon;
          return (
            <button
              key={card.tab}
              type="button"
              className="card"
              onClick={() => onSwitchTab(card.tab)}
              style={{
                padding: '18px',
                textAlign: 'left',
                cursor: 'pointer',
                display: 'flex',
                flexDirection: 'column',
                gap: '10px',
                transition: 'transform 0.15s ease, border-color 0.15s ease',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div
                  style={{
                    width: '38px',
                    height: '38px',
                    borderRadius: 'var(--radius-md)',
                    background: card.bg,
                    color: card.accent,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Icon size={20} />
                </div>
                <ArrowRight size={16} color="var(--text-subtle)" />
              </div>
              <div>
                <div style={{ fontWeight: 700, fontSize: '14.5px', color: 'var(--text-main)' }}>{card.title}</div>
                <div style={{ fontSize: '12.5px', color: 'var(--text-muted)', marginTop: '3px' }}>{card.desc}</div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Live CRM Metrics Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: '16px' }}>
        <div className="card" style={{ padding: '16px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
            <span style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-muted)' }}>Total Projects</span>
            <FolderKanban size={18} color="var(--primary)" />
          </div>
          <div style={{ fontSize: '26px', fontWeight: 800, color: 'var(--text-main)' }}>
            {modules.project?.total ?? 0}
          </div>
          <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '4px' }}>
            {modules.project?.published ?? 0} live • {modules.project?.draft ?? 0} drafts
          </div>
        </div>

        <div className="card" style={{ padding: '16px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
            <span style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-muted)' }}>Total Products</span>
            <Package size={18} color="#7C3AED" />
          </div>
          <div style={{ fontSize: '26px', fontWeight: 800, color: 'var(--text-main)' }}>
            {modules.product?.total ?? 0}
          </div>
          <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '4px' }}>
            {modules.product?.published ?? 0} live • {modules.product?.draft ?? 0} drafts
          </div>
        </div>

        <div className="card" style={{ padding: '16px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
            <span style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-muted)' }}>Total Blogs</span>
            <BookOpen size={18} color="#16A34A" />
          </div>
          <div style={{ fontSize: '26px', fontWeight: 800, color: 'var(--text-main)' }}>
            {modules.blog?.total ?? 0}
          </div>
          <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '4px' }}>
            {modules.blog?.published ?? 0} published • {modules.blog?.draft ?? 0} drafts
          </div>
        </div>

        <div className="card" style={{ padding: '16px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
            <span style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-muted)' }}>Media & Metadata Gaps</span>
            <Layers size={18} color="#D97706" />
          </div>
          <div style={{ fontSize: '26px', fontWeight: 800, color: 'var(--text-main)' }}>
            {modules.media?.total ?? 0} <span style={{ fontSize: '13px', fontWeight: 500, color: 'var(--text-muted)' }}>assets</span>
          </div>
          <div style={{ fontSize: '12px', color: totalGaps > 0 ? 'var(--warning)' : 'var(--success)', marginTop: '4px' }}>
            {totalGaps} SEO / alt-text gaps detected
          </div>
        </div>
      </div>

      {/* Recent AI Activity */}
      <div className="card">
        <div className="card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <h3 className="card-title">Recent AI Activity</h3>
            <p style={{ fontSize: '12.5px', color: 'var(--text-muted)' }}>
              Latest verified AI Studio requests, analyses, and audit events
            </p>
          </div>
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => onSwitchTab('ai-activity')}>
            View All <ArrowRight size={14} />
          </button>
        </div>
        <div style={{ padding: '12px 20px' }}>
          {recentActivities.length === 0 ? (
            <div style={{ padding: '24px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '13px' }}>
              No AI Studio tasks recorded yet. Try asking the AI Assistant or analyzing a Media asset.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {recentActivities.map((act) => (
                <div
                  key={act._id}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: '10px 12px',
                    border: '1px solid var(--border)',
                    borderRadius: 'var(--radius-sm)',
                    gap: '12px',
                    flexWrap: 'wrap',
                  }}
                >
                  <div>
                    <div style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-main)' }}>
                      {act.promptSummary || act.operation}
                    </div>
                    <div style={{ fontSize: '11.5px', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '8px', marginTop: '2px' }}>
                      <span>{act.operation}</span>
                      <span>•</span>
                      <span>Module: {act.targetModule}</span>
                      <span>•</span>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '3px' }}>
                        <Clock size={11} /> {new Date(act.createdAt).toLocaleString()}
                      </span>
                    </div>
                  </div>
                  <StatusBadge status={act.executionStatus === 'completed' ? 'success' : act.executionStatus === 'failed' ? 'danger' : 'pending'} />
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
