import React, { useState, useEffect } from 'react';
import { BarChart3, Search, Sparkles, AlertTriangle, CheckCircle2, Loader2, Database } from 'lucide-react';
import { api } from '../../lib/api.js';
import { useAuth } from '../../context/AuthContext.jsx';

export function CrmIntelligenceTab() {
  const { addToast } = useAuth();
  const [focusModule, setFocusModule] = useState('all');
  const [overviewData, setOverviewData] = useState(null);
  const [loadingOverview, setLoadingOverview] = useState(true);

  const [question, setQuestion] = useState('');
  const [querying, setQuerying] = useState(false);
  const [aiResult, setAiResult] = useState(null);

  const fetchOverview = async (mod) => {
    try {
      setLoadingOverview(true);
      const res = await api.get('/ai/intelligence/overview', { module: mod });
      if (res.success) {
        setOverviewData(res.data);
      }
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setLoadingOverview(false);
    }
  };

  useEffect(() => {
    fetchOverview(focusModule);
  }, [focusModule]);

  const handleAsk = async (e) => {
    e.preventDefault();
    if (!question.trim()) return;
    try {
      setQuerying(true);
      const res = await api.post('/ai/intelligence/query', { question, focusModule });
      if (res.success) {
        setAiResult(res.data);
      }
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setQuerying(false);
    }
  };

  const modules = overviewData?.overview?.modules || {};
  const gaps = overviewData?.overview?.metadataGaps || {};

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* Live Database Section */}
      <div className="card" style={{ padding: '20px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', marginBottom: '16px' }}>
          <div>
            <h3 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Database size={18} color="var(--primary)" /> Verified Live CRM Overview
            </h3>
            <p style={{ fontSize: '12.5px', color: 'var(--text-muted)' }}>
              Direct permission-filtered aggregations from MongoDB (never AI-estimated)
            </p>
          </div>
          <select
            className="form-control"
            style={{ width: 'auto', fontSize: '13px' }}
            value={focusModule}
            onChange={(e) => setFocusModule(e.target.value)}
          >
            <option value="all">All Permitted Modules</option>
            <option value="project">Projects</option>
            <option value="product">Products</option>
            <option value="blog">Blogs & Articles</option>
            <option value="service">Services</option>
            <option value="page">Pages</option>
            <option value="slider">Sliders</option>
            <option value="media">Media Library</option>
          </select>
        </div>

        {loadingOverview ? (
          <div style={{ padding: '20px', color: 'var(--text-muted)' }}>Loading verified database statistics...</div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(175px, 1fr))', gap: '12px' }}>
            {Object.entries(modules).map(([key, stats]) => (
              <div
                key={key}
                style={{
                  border: '1px solid var(--border)',
                  borderRadius: 'var(--radius-sm)',
                  padding: '12px 14px',
                  background: 'var(--bg-canvas)',
                }}
              >
                <div style={{ fontSize: '11.5px', textTransform: 'uppercase', fontWeight: 700, color: 'var(--text-muted)' }}>
                  {key}
                </div>
                <div style={{ fontSize: '22px', fontWeight: 800, color: 'var(--text-main)', marginTop: '2px' }}>
                  {stats.total ?? 0}
                </div>
                <div style={{ fontSize: '11.5px', color: 'var(--text-muted)', marginTop: '2px' }}>
                  {stats.published !== undefined
                    ? `${stats.published} live/published • ${stats.draft ?? 0} drafts`
                    : `${stats.images ?? 0} images • ${stats.videos ?? 0} videos`}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Metadata Gaps */}
        {Object.keys(gaps).length > 0 && (
          <div style={{ marginTop: '16px', display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
            {Object.entries(gaps).map(([gapKey, count]) => (
              <span
                key={gapKey}
                className={`badge ${count > 0 ? 'badge-warning' : 'badge-success'}`}
                style={{ padding: '5px 10px' }}
              >
                {count > 0 ? <AlertTriangle size={12} /> : <CheckCircle2 size={12} />}
                {gapKey}: {count}
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Gemini Q&A Over Live CRM Data */}
      <div className="card" style={{ padding: '20px' }}>
        <h3 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
          <Sparkles size={18} color="#7C3AED" /> Ask CRM Intelligence (Gemini Analysis)
        </h3>
        <p style={{ fontSize: '12.5px', color: 'var(--text-muted)', marginBottom: '14px' }}>
          Ask natural-language questions about drafts, published counts, SEO gaps, or search specific records.
        </p>

        <form onSubmit={handleAsk} style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
          <div style={{ position: 'relative', flex: '1 1 300px' }}>
            <Search size={15} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-subtle)' }} />
            <input
              type="text"
              className="form-control"
              style={{ paddingLeft: '36px' }}
              placeholder="e.g. Which articles are missing SEO meta descriptions or still drafts?"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
            />
          </div>
          <button type="submit" className="btn btn-primary" disabled={querying || !question.trim()}>
            {querying ? <Loader2 size={15} className="animate-spin" /> : <BarChart3 size={15} />}
            {querying ? 'Analyzing...' : 'Analyze with Gemini'}
          </button>
        </form>

        {aiResult && (
          <div
            style={{
              marginTop: '16px',
              border: '1px solid rgba(109, 40, 217, 0.3)',
              borderRadius: 'var(--radius-md)',
              padding: '16px',
              background: 'var(--bg-canvas)',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
              <span className="badge badge-info">AI Suggestion / Summary ({aiResult.model})</span>
              <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                Tools: {aiResult.toolsUsed?.join(', ')}
              </span>
            </div>
            <div style={{ fontSize: '13.5px', lineHeight: 1.6, color: 'var(--text-main)', whiteSpace: 'pre-wrap' }}>
              {aiResult.answer}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
