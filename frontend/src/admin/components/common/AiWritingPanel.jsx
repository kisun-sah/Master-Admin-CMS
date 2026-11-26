import React, { useState } from 'react';
import { Sparkles, Check, X, RotateCcw, Loader2, AlertCircle } from 'lucide-react';
import { api } from '../../lib/api.js';

const AI_ACTIONS = [
  { id: 'improve', label: 'Improve Writing', needsInstruction: false },
  { id: 'grammar', label: 'Fix Grammar', needsInstruction: false },
  { id: 'rewrite_tone', label: 'Rewrite Tone', hasTone: true },
  { id: 'expand', label: 'Expand', needsInstruction: false },
  { id: 'summarize', label: 'Summarize', needsInstruction: false },
  { id: 'bullets', label: 'Convert to Bullets', needsInstruction: false },
  { id: 'headings', label: 'Generate Headings', needsInstruction: true },
  { id: 'intro', label: 'Write Intro', needsInstruction: true },
  { id: 'conclusion', label: 'Write Conclusion', needsInstruction: false },
  { id: 'faq', label: 'Generate FAQs', needsInstruction: false },
  { id: 'seo', label: 'Suggest SEO & Excerpt', needsInstruction: false },
  { id: 'alt_text', label: 'Image Alt Text', needsInstruction: true },
  { id: 'full_draft', label: 'Draft Full Article', hasTone: true, needsInstruction: true },
];

const TONES = ['Professional', 'Concise', 'Technical', 'Persuasive', 'Conversational'];

export function AiWritingPanel({ editor, articleContext = {}, onApplyMetadata, onClose }) {
  const [selectedAction, setSelectedAction] = useState('improve');
  const [tone, setTone] = useState('Professional');
  const [instruction, setInstruction] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [proposal, setProposal] = useState(null); // { data, range: { from, to } | null }

  const selection = editor?.state?.selection;
  const hasRangeSelection = Boolean(selection && selection.from < selection.to);
  const currentSelectedText = hasRangeSelection
    ? editor.state.doc.textBetween(selection.from, selection.to, ' ')
    : '';
  const selectedImageAttrs = editor?.isActive('image') ? editor.getAttributes('image') : null;

  const activeConfig = AI_ACTIONS.find((a) => a.id === selectedAction) || AI_ACTIONS[0];

  const handleGenerate = async () => {
    setErrorMsg('');
    const rangeSnapshot = hasRangeSelection ? { from: selection.from, to: selection.to } : null;
    const textSnapshot = currentSelectedText;

    try {
      setLoading(true);
      const imageHint = selectedImageAttrs?.src || articleContext.featuredImage || '';
      const res = await api.post('/ai/writing', {
        action: selectedAction,
        selectedText: textSnapshot,
        fullHtml: editor?.getHTML() || '',
        title: articleContext.title || '',
        excerpt: articleContext.excerpt || '',
        tone,
        instruction,
        imageUrl: imageHint,
      });

      if (res.success && res.data) {
        setProposal({
          data: res.data,
          range: rangeSnapshot,
          hadImageSelected: Boolean(selectedImageAttrs),
        });
      }
    } catch (err) {
      setErrorMsg(err.message || 'Unable to generate suggestion.');
    } finally {
      setLoading(false);
    }
  };

  const handleAccept = () => {
    if (!proposal?.data || !editor) return;
    const { data, range } = proposal;

    if (data.scope === 'metadata' && data.seoSuggestion) {
      onApplyMetadata?.(data.seoSuggestion);
      setProposal(null);
      return;
    }

    if (data.scope === 'alt_text' && data.suggestionText) {
      if (editor.isActive('image')) {
        editor.chain().focus().updateAttributes('image', { alt: data.suggestionText }).run();
      } else {
        navigator.clipboard?.writeText(data.suggestionText);
      }
      setProposal(null);
      return;
    }

    if (data.suggestionHtml) {
      if (data.scope === 'selection' && range && range.from < range.to) {
        editor
          .chain()
          .focus()
          .insertContentAt({ from: range.from, to: range.to }, data.suggestionHtml)
          .run();
      } else if (data.scope === 'insert') {
        editor.chain().focus().insertContent(data.suggestionHtml).run();
      } else {
        // Document-level or unhighlighted full improvement — only replaced on explicit Accept
        editor.commands.setContent(data.suggestionHtml, true);
      }
    }

    setProposal(null);
  };

  const handleReject = () => {
    setProposal(null);
    setErrorMsg('');
  };

  return (
    <div
      style={{
        borderBottom: '1px solid var(--border)',
        background: 'linear-gradient(135deg, rgba(59, 102, 212, 0.05) 0%, rgba(124, 58, 237, 0.06) 100%)',
        padding: '12px 14px',
      }}
    >
      {/* Header Row */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px', gap: '8px', flexWrap: 'wrap' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '5px',
              fontSize: '12.5px',
              fontWeight: 700,
              color: '#5B21B6',
              background: 'rgba(124, 58, 237, 0.12)',
              padding: '3px 9px',
              borderRadius: '999px',
            }}
          >
            <Sparkles size={13} /> Gemini AI Writing Assistant
          </span>
          <span style={{ fontSize: '11.5px', color: 'var(--text-muted)' }}>
            {hasRangeSelection
              ? `Selection mode (${currentSelectedText.length} chars) — edits only selected range on Accept`
              : selectedImageAttrs
              ? 'Image selected — ready for alt text suggestion'
              : 'Document mode — preview before accepting'}
          </span>
        </div>

        <button
          type="button"
          className="rte-btn"
          onClick={onClose}
          title="Close AI Assistant"
          aria-label="Close AI Assistant"
        >
          <X size={15} />
        </button>
      </div>

      {/* Action Pills */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginBottom: '10px' }}>
        {AI_ACTIONS.map((act) => {
          const active = selectedAction === act.id;
          return (
            <button
              key={act.id}
              type="button"
              onClick={() => {
                setSelectedAction(act.id);
                setErrorMsg('');
              }}
              style={{
                fontSize: '11.5px',
                fontWeight: active ? 600 : 500,
                padding: '4px 10px',
                borderRadius: '999px',
                border: active ? '1px solid #6D28D9' : '1px solid var(--border)',
                background: active ? '#6D28D9' : 'var(--surface)',
                color: active ? '#FFFFFF' : 'var(--text-main)',
                cursor: 'pointer',
              }}
            >
              {act.label}
            </button>
          );
        })}
      </div>

      {/* Controls Row */}
      <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
        {activeConfig.hasTone && (
          <select
            className="form-control"
            style={{ width: '150px', fontSize: '12.5px', padding: '6px 10px' }}
            value={tone}
            onChange={(e) => setTone(e.target.value)}
            aria-label="Select Tone"
          >
            {TONES.map((t) => (
              <option key={t} value={t}>
                Tone: {t}
              </option>
            ))}
          </select>
        )}

        <input
          type="text"
          className="form-control"
          style={{ flex: '1 1 240px', fontSize: '12.5px', padding: '6px 10px' }}
          placeholder={
            selectedAction === 'full_draft'
              ? 'Describe the article topic, target audience, and key points...'
              : selectedAction === 'alt_text'
              ? 'Optional context describing the selected or featured image...'
              : 'Optional guidance (e.g., focus on security benefits, keep under 120 words)...'
          }
          value={instruction}
          onChange={(e) => setInstruction(e.target.value)}
        />

        <button
          type="button"
          className="btn btn-primary btn-sm"
          style={{
            background: 'linear-gradient(135deg, #3B66D4 0%, #6D28D9 100%)',
            borderColor: 'transparent',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
          }}
          onClick={handleGenerate}
          disabled={loading}
        >
          {loading ? <Loader2 size={14} className="animate-spin" /> : <Sparkles size={14} />}
          {loading ? 'Generating...' : 'Generate'}
        </button>
      </div>

      {/* Error State */}
      {errorMsg && (
        <div
          style={{
            marginTop: '10px',
            padding: '8px 12px',
            borderRadius: 'var(--radius-sm)',
            background: 'var(--danger-bg)',
            color: 'var(--danger)',
            fontSize: '12.5px',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
          }}
        >
          <AlertCircle size={15} />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Proposal Preview with Accept / Retry / Reject */}
      {proposal && (
        <div
          style={{
            marginTop: '12px',
            border: '1px solid rgba(109, 40, 217, 0.35)',
            borderRadius: 'var(--radius-sm)',
            background: 'var(--surface)',
            overflow: 'hidden',
          }}
        >
          <div
            style={{
              padding: '8px 12px',
              background: 'rgba(109, 40, 217, 0.08)',
              borderBottom: '1px solid var(--border)',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '8px',
            }}
          >
            <span style={{ fontSize: '12px', fontWeight: 700, color: 'var(--text-main)' }}>
              Proposed AI Change ({proposal.data.model})
            </span>

            <div style={{ display: 'flex', gap: '6px' }}>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={handleAccept}
              >
                <Check size={14} /> Accept
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={handleGenerate}
                disabled={loading}
              >
                <RotateCcw size={13} /> Retry
              </button>
              <button
                type="button"
                className="btn btn-outline-danger btn-sm"
                onClick={handleReject}
              >
                <X size={14} /> Reject
              </button>
            </div>
          </div>

          <div style={{ padding: '12px', maxHeight: '220px', overflowY: 'auto', fontSize: '13px', color: 'var(--text-main)' }}>
            {proposal.data.seoSuggestion ? (
              <div style={{ display: 'grid', gap: '6px' }}>
                <div><strong>SEO Title:</strong> {proposal.data.seoSuggestion.seoTitle}</div>
                <div><strong>Meta Description:</strong> {proposal.data.seoSuggestion.metaDescription}</div>
                <div><strong>Excerpt:</strong> {proposal.data.seoSuggestion.excerpt}</div>
                {proposal.data.seoSuggestion.tags?.length > 0 && (
                  <div><strong>Tags:</strong> {proposal.data.seoSuggestion.tags.join(', ')}</div>
                )}
              </div>
            ) : proposal.data.suggestionText ? (
              <div>
                <strong>Suggested Text:</strong> {proposal.data.suggestionText}
                {!proposal.hadImageSelected && proposal.data.scope === 'alt_text' && (
                  <p style={{ fontSize: '11.5px', color: 'var(--text-muted)', marginTop: '4px' }}>
                    Tip: Click an image inside the editor first to apply alt text directly, or click Accept to copy to clipboard.
                  </p>
                )}
              </div>
            ) : (
              <div
                className="rte-editor-content"
                dangerouslySetInnerHTML={{ __html: proposal.data.suggestionHtml || '' }}
              />
            )}
          </div>
        </div>
      )}
    </div>
  );
}
