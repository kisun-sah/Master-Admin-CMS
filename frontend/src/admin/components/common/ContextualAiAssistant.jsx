import React, { useState } from 'react';
import {
  Sparkles,
  X,
  Send,
  Check,
  RotateCcw,
  Loader2,
  CheckCheck,
} from 'lucide-react';
import { api } from '../../lib/api.js';
import { useAuth } from '../../context/AuthContext.jsx';

/**
 * Merges contextual AI suggestion payloads cleanly into module form state
 * without clobbering unrelated fields or breaking module SEO schemas.
 */
export function mergeAiFormPatch(prev, patch = {}, { seoMode = 'standard', fieldMap = {} } = {}) {
  const next = { ...prev };
  const seoPatch = patch.seo && typeof patch.seo === 'object' ? patch.seo : {};
  const nextSeoTitle = patch.seoTitle ?? seoPatch.metaTitle ?? seoPatch.seoTitle ?? seoPatch.title;
  const nextMetaDesc = patch.metaDescription ?? seoPatch.metaDescription;
  const nextTags = patch.tags ?? seoPatch.tags ?? seoPatch.focusKeywords;

  Object.entries(patch).forEach(([rawKey, value]) => {
    if (value === undefined || value === null || value === '') return;
    if (['seo', 'seoTitle', 'metaDescription', 'tags'].includes(rawKey)) return;

    const targetKey = fieldMap[rawKey] || rawKey;
    if (targetKey === 'features' && Array.isArray(value) && Array.isArray(prev.features)) {
      next.features = value.map((item, idx) =>
        typeof item === 'string'
          ? { title: item, description: '', icon: 'CheckCircle', order: idx + 1 }
          : { icon: 'CheckCircle', order: idx + 1, ...item }
      );
      return;
    }

    if (targetKey === 'faqs' && Array.isArray(value) && Array.isArray(prev.faqs)) {
      next.faqs = value.filter((f) => f && (f.question || f.answer));
      return;
    }

    if (targetKey in prev) {
      next[targetKey] = value;
    }
  });

  if (patch.title && 'slug' in prev && !prev.slug && typeof patch.title === 'string') {
    next.slug = patch.title
      .toLowerCase()
      .trim()
      .replace(/[^\w\s-]/g, '')
      .replace(/[\s_-]+/g, '-')
      .replace(/^-+|-+$/g, '');
  }

  if (nextTags && 'tags' in prev) {
    if (Array.isArray(nextTags)) {
      next.tags = typeof prev.tags === 'string' ? nextTags.join(', ') : nextTags;
    } else if (typeof nextTags === 'string') {
      next.tags = typeof prev.tags === 'string' ? nextTags : nextTags.split(',').map((t) => t.trim()).filter(Boolean);
    }
  }

  if (prev.seo && (nextSeoTitle || nextMetaDesc || (seoMode === 'portfolio' && nextTags))) {
    if (seoMode === 'portfolio') {
      const keywords = Array.isArray(nextTags)
        ? nextTags
        : typeof nextTags === 'string'
        ? nextTags.split(',').map((t) => t.trim()).filter(Boolean)
        : prev.seo.focusKeywords;
      next.seo = {
        ...prev.seo,
        ...(nextSeoTitle ? { metaTitle: nextSeoTitle, ogTitle: prev.seo.ogTitle || nextSeoTitle } : {}),
        ...(nextMetaDesc ? { metaDescription: nextMetaDesc, ogDescription: prev.seo.ogDescription || nextMetaDesc } : {}),
        ...(keywords ? { focusKeywords: keywords } : {}),
      };
    } else {
      next.seo = {
        ...prev.seo,
        ...(nextSeoTitle ? { title: nextSeoTitle } : {}),
        ...(nextMetaDesc ? { metaDescription: nextMetaDesc } : {}),
      };
    }
  }

  return next;
}

export function ContextualAiAssistant({
  isOpen,
  onClose,
  moduleKey,
  moduleLabel,
  currentFields = {},
  imageUrl = '',
  quickActions = [],
  onApplyField,
  onApplyAll,
}) {
  const { addToast } = useAuth();
  const [instruction, setInstruction] = useState('');
  const [loading, setLoading] = useState(false);
  const [lastRequest, setLastRequest] = useState(null);
  const [result, setResult] = useState(null);
  const [editableSuggestions, setEditableSuggestions] = useState({});
  const [rejectedKeys, setRejectedKeys] = useState(new Set());

  if (!isOpen) return null;

  const runAssist = async (promptText, actionType = 'context_assist') => {
    const cleanPrompt = (promptText ?? instruction).trim();
    if (!cleanPrompt || loading) return;

    setLastRequest({ promptText: cleanPrompt, actionType });
    setLoading(true);
    setRejectedKeys(new Set());

    try {
      const res = await api.post('/ai/context-assist', {
        moduleKey,
        actionType,
        instruction: cleanPrompt,
        currentFields,
        imageUrl,
      });

      if (res.success && res.data) {
        setResult(res.data);
        const flat = { ...(res.data.suggestions || {}) };
        if (res.data.altText && !flat.altText && ['media', 'partner'].includes(moduleKey)) {
          flat.altText = res.data.altText;
        }
        if (res.data.seoSuggestions?.seoTitle && !flat.seoTitle) {
          flat.seoTitle = res.data.seoSuggestions.seoTitle;
        }
        if (res.data.seoSuggestions?.metaDescription && !flat.metaDescription) {
          flat.metaDescription = res.data.seoSuggestions.metaDescription;
        }
        setEditableSuggestions(flat);
      }
    } catch (err) {
      addToast(err.message || 'AI suggestion request failed.', 'error');
    } finally {
      setLoading(false);
    }
  };

  const pendingEntries = Object.entries(editableSuggestions).filter(([k]) => !rejectedKeys.has(k));

  const handleAcceptOne = (key) => {
    onApplyField?.(key, editableSuggestions[key]);
    setRejectedKeys((prev) => new Set([...prev, key]));
    addToast(`Applied AI suggestion for '${key}'.`, 'success');
  };

  const handleRejectOne = (key) => {
    setRejectedKeys((prev) => new Set([...prev, key]));
  };

  const handleAcceptAll = () => {
    const acceptedObj = {};
    pendingEntries.forEach(([k, v]) => {
      acceptedObj[k] = v;
    });
    if (onApplyAll) {
      onApplyAll(acceptedObj);
    } else if (onApplyField) {
      Object.entries(acceptedObj).forEach(([k, v]) => onApplyField(k, v));
    }
    setResult(null);
    setEditableSuggestions({});
    addToast('All accepted AI suggestions applied to form.', 'success');
  };

  return (
    <div
      className="card"
      style={{
        border: '1px solid rgba(124, 58, 237, 0.35)',
        boxShadow: 'var(--shadow-lg)',
        overflow: 'hidden',
      }}
    >
      {/* Header */}
      <div
        style={{
          padding: '12px 14px',
          background: 'linear-gradient(135deg, #3B66D4 0%, #7C3AED 100%)',
          color: '#FFFFFF',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '8px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0 }}>
          <Sparkles size={16} />
          <div style={{ minWidth: 0 }}>
            <div style={{ fontSize: '13.5px', fontWeight: 700 }}>
              AI Assistant · {moduleLabel || moduleKey}
            </div>
            <div style={{ fontSize: '11px', opacity: 0.85 }}>
              Review suggestions before applying
            </div>
          </div>
        </div>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            style={{
              background: 'rgba(255,255,255,0.18)',
              border: 'none',
              color: '#FFFFFF',
              borderRadius: '6px',
              padding: '4px',
              cursor: 'pointer',
              display: 'flex',
            }}
            aria-label="Close AI Assistant"
          >
            <X size={14} />
          </button>
        )}
      </div>

      <div style={{ padding: '14px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
        {/* Quick Contextual Actions */}
        {quickActions.length > 0 && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
            {quickActions.map((qa) => (
              <button
                key={qa.label}
                type="button"
                disabled={loading}
                onClick={() => runAssist(qa.instruction, qa.actionType || 'context_assist')}
                className="btn btn-secondary btn-sm"
                style={{ fontSize: '11.5px', padding: '4px 9px' }}
              >
                <Sparkles size={11} color="#7C3AED" /> {qa.label}
              </button>
            ))}
          </div>
        )}

        {/* Custom Instruction Prompt */}
        <div style={{ display: 'flex', gap: '6px' }}>
          <input
            type="text"
            className="form-control"
            style={{ fontSize: '12.5px', padding: '7px 10px' }}
            placeholder={`Ask AI about this ${moduleKey}...`}
            value={instruction}
            onChange={(e) => setInstruction(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                runAssist();
              }
            }}
          />
          <button
            type="button"
            disabled={loading || !instruction.trim()}
            onClick={() => runAssist()}
            className="btn btn-primary btn-sm"
            style={{ background: '#7C3AED', borderColor: '#7C3AED' }}
          >
            {loading ? <Loader2 size={14} style={{ animation: 'spin 1s linear infinite' }} /> : <Send size={14} />}
          </button>
        </div>

        {/* Field-by-Field Suggestion Approval List */}
        {loading && (
          <div style={{ padding: '14px', textAlign: 'center', fontSize: '12.5px', color: 'var(--text-muted)' }}>
            Generating schema-aware suggestions with Gemini...
          </div>
        )}

        {!loading && result && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <div style={{ fontSize: '12px', color: 'var(--text-muted)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span>{result.summaryNote}</span>
              {lastRequest && (
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  style={{ padding: '2px 8px', fontSize: '11px' }}
                  onClick={() => runAssist(lastRequest.promptText, lastRequest.actionType)}
                >
                  <RotateCcw size={11} /> Retry
                </button>
              )}
            </div>

            {pendingEntries.length === 0 ? (
              <div style={{ fontSize: '12px', color: 'var(--text-muted)', padding: '8px', background: 'var(--bg-canvas)', borderRadius: '6px' }}>
                No pending suggestions remaining.
              </div>
            ) : (
              <>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', maxHeight: '340px', overflowY: 'auto' }}>
                  {pendingEntries.map(([fieldKey, fieldVal]) => {
                    const displayVal = typeof fieldVal === 'object' ? JSON.stringify(fieldVal, null, 2) : String(fieldVal || '');
                    const isLong = displayVal.length > 90 || displayVal.includes('<');
                    return (
                      <div
                        key={fieldKey}
                        style={{
                          border: '1px solid var(--border)',
                          borderRadius: 'var(--radius-sm)',
                          padding: '8px 10px',
                          background: 'var(--bg-canvas)',
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                          <span style={{ fontSize: '11.5px', fontWeight: 700, color: 'var(--primary)' }}>
                            {fieldKey}
                          </span>
                          <div style={{ display: 'flex', gap: '4px' }}>
                            <button
                              type="button"
                              onClick={() => handleAcceptOne(fieldKey)}
                              title={`Accept ${fieldKey}`}
                              style={{
                                border: '1px solid var(--success)',
                                background: 'var(--success-bg)',
                                color: 'var(--success)',
                                borderRadius: '4px',
                                padding: '2px 6px',
                                cursor: 'pointer',
                                display: 'inline-flex',
                                alignItems: 'center',
                              }}
                            >
                              <Check size={13} />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleRejectOne(fieldKey)}
                              title={`Reject ${fieldKey}`}
                              style={{
                                border: '1px solid var(--border)',
                                background: 'var(--surface)',
                                color: 'var(--danger)',
                                borderRadius: '4px',
                                padding: '2px 6px',
                                cursor: 'pointer',
                                display: 'inline-flex',
                                alignItems: 'center',
                              }}
                            >
                              <X size={13} />
                            </button>
                          </div>
                        </div>

                        {isLong ? (
                          <textarea
                            rows={3}
                            className="form-control"
                            style={{ fontSize: '12px', padding: '6px 8px' }}
                            value={displayVal}
                            onChange={(e) =>
                              setEditableSuggestions((prev) => ({ ...prev, [fieldKey]: e.target.value }))
                            }
                          />
                        ) : (
                          <input
                            type="text"
                            className="form-control"
                            style={{ fontSize: '12px', padding: '5px 8px' }}
                            value={displayVal}
                            onChange={(e) =>
                              setEditableSuggestions((prev) => ({ ...prev, [fieldKey]: e.target.value }))
                            }
                          />
                        )}
                      </div>
                    );
                  })}
                </div>

                <button
                  type="button"
                  onClick={handleAcceptAll}
                  className="btn btn-primary btn-sm w-full"
                  style={{ background: 'linear-gradient(135deg, #3B66D4, #7C3AED)', borderColor: 'transparent' }}
                >
                  <CheckCheck size={14} /> Apply All ({pendingEntries.length}) Suggestions
                </button>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
