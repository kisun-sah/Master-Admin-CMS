import React, { useState } from 'react';
import { Sparkles, Check, X, Loader2, RotateCcw } from 'lucide-react';
import { api } from '../../lib/api.js';
import { useAuth } from '../../context/AuthContext.jsx';

export function AiImageAnalyzeButton({
  moduleKey,
  imageUrl,
  currentFields = {},
  onApplySuggestions,
  label = 'AI Analyze Image',
}) {
  const { addToast } = useAuth();
  const [loading, setLoading] = useState(false);
  const [analysisData, setAnalysisData] = useState(null);
  const [selectedKeys, setSelectedKeys] = useState({});

  const handleAnalyze = async () => {
    if (!imageUrl) {
      addToast('Select or upload an image first before running AI analysis.', 'warning');
      return;
    }
    try {
      setLoading(true);
      const res = await api.post('/ai/media/autofill', {
        moduleKey,
        imageUrl,
        currentFields,
      });
      if (res.success && res.data) {
        const merged = { ...(res.data.suggestions || {}) };
        if (res.data.altText) merged.altText = res.data.altText;
        if (res.data.seoSuggestions?.seoTitle) merged.seoTitle = res.data.seoSuggestions.seoTitle;
        if (res.data.seoSuggestions?.metaDescription) merged.metaDescription = res.data.seoSuggestions.metaDescription;
        if (res.data.seoSuggestions?.tags?.length) merged.tags = res.data.seoSuggestions.tags;

        const initialChecks = {};
        Object.keys(merged).forEach((k) => {
          // Only pre-check empty fields so existing content is never silently overwritten
          const existing = currentFields?.[k];
          initialChecks[k] = !existing || (Array.isArray(existing) && existing.length === 0);
        });
        setSelectedKeys(initialChecks);
        setAnalysisData(merged);
      }
    } catch (err) {
      addToast(err.message || 'Image analysis failed.', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleApply = () => {
    if (!analysisData) return;
    const toApply = {};
    Object.entries(analysisData).forEach(([k, v]) => {
      if (selectedKeys[k]) toApply[k] = v;
    });
    if (Object.keys(toApply).length === 0) {
      addToast('Select at least one suggested field to apply.', 'warning');
      return;
    }
    onApplySuggestions?.(toApply);
    setAnalysisData(null);
    addToast('Selected image metadata suggestions applied cleanly.', 'success');
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
      <button
        type="button"
        onClick={handleAnalyze}
        disabled={loading || !imageUrl}
        className="btn btn-secondary btn-sm w-full"
        style={{
          borderColor: imageUrl ? 'rgba(124, 58, 237, 0.4)' : undefined,
          color: imageUrl ? '#7C3AED' : undefined,
          fontWeight: 600,
        }}
      >
        {loading ? (
          <>
            <Loader2 size={14} style={{ animation: 'spin 1s linear infinite' }} /> Analyzing Image...
          </>
        ) : (
          <>
            <Sparkles size={14} /> {label}
          </>
        )}
      </button>

      {analysisData && (
        <div
          style={{
            border: '1px solid rgba(124, 58, 237, 0.3)',
            borderRadius: 'var(--radius-sm)',
            padding: '10px',
            background: 'var(--bg-canvas)',
            display: 'flex',
            flexDirection: 'column',
            gap: '8px',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '12px', fontWeight: 700 }}>
            <span style={{ color: '#7C3AED' }}>Editable Image Suggestions</span>
            <div style={{ display: 'flex', gap: '4px' }}>
              <button type="button" className="btn-icon" onClick={handleAnalyze} title="Retry">
                <RotateCcw size={13} />
              </button>
              <button type="button" className="btn-icon" onClick={() => setAnalysisData(null)} title="Dismiss">
                <X size={13} />
              </button>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', maxHeight: '220px', overflowY: 'auto' }}>
            {Object.entries(analysisData).map(([k, v]) => {
              const strVal = Array.isArray(v) ? v.join(', ') : String(v || '');
              return (
                <label
                  key={k}
                  style={{
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: '6px',
                    fontSize: '11.5px',
                    padding: '4px 6px',
                    borderRadius: '4px',
                    background: 'var(--surface)',
                    border: '1px solid var(--border)',
                    cursor: 'pointer',
                  }}
                >
                  <input
                    type="checkbox"
                    checked={Boolean(selectedKeys[k])}
                    onChange={(e) => setSelectedKeys((prev) => ({ ...prev, [k]: e.target.checked }))}
                    style={{ marginTop: '3px' }}
                  />
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div style={{ fontWeight: 700, color: 'var(--text-main)' }}>{k}</div>
                    <div style={{ color: 'var(--text-muted)', wordBreak: 'break-word' }}>
                      {strVal.replace(/<[^>]+>/g, '').slice(0, 120)}
                    </div>
                  </div>
                </label>
              );
            })}
          </div>

          <button
            type="button"
            onClick={handleApply}
            className="btn btn-primary btn-sm w-full"
            style={{ background: '#7C3AED', borderColor: '#7C3AED' }}
          >
            <Check size={14} /> Apply Selected Suggestions
          </button>
        </div>
      )}
    </div>
  );
}
