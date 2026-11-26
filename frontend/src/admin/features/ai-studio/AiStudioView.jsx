import React, { useState, useEffect } from 'react';
import { Sparkles } from 'lucide-react';
import { api } from '../../lib/api.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { AiDashboardTab } from './AiDashboardTab.jsx';
import { AiAssistantTab } from './AiAssistantTab.jsx';
import { ContentGeneratorTab } from './ContentGeneratorTab.jsx';
import { CrmIntelligenceTab } from './CrmIntelligenceTab.jsx';
import { MediaIntelligenceTab } from './MediaIntelligenceTab.jsx';
import { AiActivityTab } from './AiActivityTab.jsx';
import { AiSettingsTab } from './AiSettingsTab.jsx';

const TABS = [
  { key: 'ai-studio', label: 'AI Dashboard' },
  { key: 'ai-assistant', label: 'AI Assistant' },
  { key: 'ai-generator', label: 'Content Generator' },
  { key: 'ai-intelligence', label: 'CRM Intelligence' },
  { key: 'ai-media', label: 'Media Intelligence' },
  { key: 'ai-activity', label: 'AI Activity' },
  { key: 'ai-settings', label: 'AI Settings' },
];

export function AiStudioView({ initialTab = 'ai-studio', onNavigate }) {
  const { addToast } = useAuth();
  const [activeTab, setActiveTab] = useState(initialTab);
  const [dashboardData, setDashboardData] = useState(null);
  const [loadingDashboard, setLoadingDashboard] = useState(true);

  useEffect(() => {
    if (initialTab) setActiveTab(initialTab);
  }, [initialTab]);

  const fetchDashboard = async () => {
    try {
      setLoadingDashboard(true);
      const res = await api.get('/ai/dashboard');
      if (res.success) {
        setDashboardData(res.data);
      }
    } catch (err) {
      addToast(err.message || 'Failed to load AI Studio dashboard', 'error');
    } finally {
      setLoadingDashboard(false);
    }
  };

  useEffect(() => {
    fetchDashboard();
  }, []);

  const handleSwitchTab = (tabKey) => {
    setActiveTab(tabKey);
    if (onNavigate) onNavigate(tabKey);
  };

  return (
    <div>
      {/* Shared Studio Header & Tabs */}
      <div className="card" style={{ marginBottom: '20px', overflow: 'hidden' }}>
        <div
          style={{
            padding: '18px 22px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '12px',
            borderBottom: '1px solid var(--border)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div
              style={{
                width: '38px',
                height: '38px',
                borderRadius: 'var(--radius-md)',
                background: 'linear-gradient(135deg, #3B66D4 0%, #7C3AED 100%)',
                color: '#FFFFFF',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Sparkles size={20} />
            </div>
            <div>
              <h1 style={{ fontSize: '19px', fontWeight: 700, color: 'var(--text-main)' }}>
                CRM AI Studio
              </h1>
              <p style={{ fontSize: '12.5px', color: 'var(--text-muted)' }}>
                Intelligent CRM Assistant, Media Analysis & Schema-Safe Content Workspace
              </p>
            </div>
          </div>

          <span
            className={`badge ${dashboardData?.geminiStatus?.configured ? 'badge-success' : 'badge-warning'}`}
          >
            {dashboardData?.geminiStatus?.configured
              ? `Gemini Ready (${dashboardData.geminiStatus.defaultModel})`
              : 'API Key Not Configured'}
          </span>
        </div>

        <div className="tabs-header" style={{ padding: '0 20px', marginBottom: 0, overflowX: 'auto' }}>
          {TABS.map((tab) => (
            <button
              key={tab.key}
              type="button"
              className={`tab-btn ${activeTab === tab.key ? 'active' : ''}`}
              onClick={() => handleSwitchTab(tab.key)}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Active Studio Subview */}
      {activeTab === 'ai-studio' && (
        <AiDashboardTab
          dashboardData={dashboardData}
          loading={loadingDashboard}
          onSwitchTab={handleSwitchTab}
        />
      )}
      {activeTab === 'ai-assistant' && <AiAssistantTab />}
      {activeTab === 'ai-generator' && <ContentGeneratorTab />}
      {activeTab === 'ai-intelligence' && <CrmIntelligenceTab />}
      {activeTab === 'ai-media' && <MediaIntelligenceTab />}
      {activeTab === 'ai-activity' && <AiActivityTab />}
      {activeTab === 'ai-settings' && <AiSettingsTab onSettingsUpdated={fetchDashboard} />}
    </div>
  );
}
