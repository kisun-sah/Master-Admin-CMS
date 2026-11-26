import React, { useState } from 'react';
import {
  ArrowLeft,
  Eye,
  Edit3,
  Save,
  Rocket,
  Sparkles,
  Image as ImageIcon,
  SlidersHorizontal,
} from 'lucide-react';
import { MediaPickerModal } from './MediaPickerModal.jsx';
import { ContextualAiAssistant } from './ContextualAiAssistant.jsx';
import { AiImageAnalyzeButton } from './AiImageAnalyzeButton.jsx';
import { resolveMediaUrl } from '../../lib/api.js';

export function FormPageShell({
  title,
  subtitle,
  backLabel = 'Back to List',
  onCancel,
  isEditing = false,
  loading = false,
  saving = false,
  status = 'draft',
  statusOptions = [
    { value: 'draft', label: 'Draft' },
    { value: 'published', label: 'Published' },
  ],
  onStatusChange,
  onSaveDraft,
  onPublish,
  onSubmit,
  featuredImage,
  onFeaturedImageChange,
  featuredImageLabel = 'Featured Image',
  onOpenAiAssistant,
  aiModuleKey = '',
  aiModuleLabel = '',
  aiCurrentFields = {},
  aiQuickActions = [],
  onApplyAiField,
  onApplyAiAll,
  aiImageAnalyzeLabel = 'AI Analyze Image',
  previewContent = null,
  sidebarExtra = null,
  children,
}) {
  const [previewMode, setPreviewMode] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [aiPanelOpen, setAiPanelOpen] = useState(false);

  if (loading) {
    return (
      <div className="card" style={{ padding: '48px', textAlign: 'center', color: 'var(--text-muted)' }}>
        Loading record details...
      </div>
    );
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (onSubmit) onSubmit(e);
      }}
      style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}
    >
      {/* Top Sticky Action Bar */}
      <div
        className="card"
        style={{
          padding: '14px 20px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '12px',
          position: 'sticky',
          top: '12px',
          zIndex: 25,
          boxShadow: 'var(--shadow-md)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', minWidth: 0 }}>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={onCancel}
            title={backLabel}
          >
            <ArrowLeft size={15} /> {backLabel}
          </button>
          <div style={{ minWidth: 0 }}>
            <h1
              style={{
                fontSize: '18px',
                fontWeight: 700,
                color: 'var(--text-main)',
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
              }}
            >
              {title}
            </h1>
            {subtitle && (
              <p style={{ fontSize: '12px', color: 'var(--text-muted)' }}>{subtitle}</p>
            )}
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
          {previewContent && (
            <button
              type="button"
              className={`btn btn-sm ${previewMode ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setPreviewMode((prev) => !prev)}
            >
              {previewMode ? <Edit3 size={14} /> : <Eye size={14} />}
              <span>{previewMode ? 'Edit Form' : 'Content Preview'}</span>
            </button>
          )}

          {(aiModuleKey || onOpenAiAssistant) && (
            <button
              type="button"
              className={`btn btn-sm ${aiPanelOpen ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => (aiModuleKey ? setAiPanelOpen((prev) => !prev) : onOpenAiAssistant?.())}
              style={
                aiPanelOpen
                  ? undefined
                  : { borderColor: 'rgba(124, 58, 237, 0.35)', color: '#7C3AED' }
              }
            >
              <Sparkles size={14} /> AI Assistant
            </button>
          )}

          <button type="button" className="btn btn-secondary btn-sm" onClick={onCancel}>
            Cancel
          </button>

          {onSaveDraft && (
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              disabled={saving}
              onClick={onSaveDraft}
            >
              <Save size={14} /> Save Draft
            </button>
          )}

          {onPublish && !isEditing && (
            <button
              type="button"
              className="btn btn-primary btn-sm"
              disabled={saving}
              onClick={onPublish}
            >
              <Rocket size={14} /> {saving ? 'Saving...' : 'Publish'}
            </button>
          )}

          {(!onPublish || isEditing) && (
            <button type="submit" className="btn btn-primary btn-sm" disabled={saving}>
              <Save size={14} /> {saving ? 'Saving...' : isEditing ? 'Update' : 'Save'}
            </button>
          )}
        </div>
      </div>

      {/* Main Content Area: Preview or Two-Column Form Grid */}
      {previewMode && previewContent ? (
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Live Content Preview</h2>
            <span className="badge badge-info">Preview Mode</span>
          </div>
          <div className="card-body">{previewContent}</div>
        </div>
      ) : (
        <div
          className="form-page-grid"
          style={{
            display: 'grid',
            gridTemplateColumns: aiModuleKey && aiPanelOpen ? 'minmax(0, 1fr) 360px' : 'minmax(0, 1fr) 320px',
            gap: '20px',
            alignItems: 'start',
          }}
        >
          {/* Primary Left Column */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', minWidth: 0 }}>
            {children}
          </div>

          {/* Right Inspector Rail: Contextual AI + Publishing + Featured Media + Extra */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            {aiModuleKey && aiPanelOpen && (
              <ContextualAiAssistant
                isOpen={aiPanelOpen}
                onClose={() => setAiPanelOpen(false)}
                moduleKey={aiModuleKey}
                moduleLabel={aiModuleLabel}
                currentFields={aiCurrentFields}
                imageUrl={featuredImage || ''}
                quickActions={aiQuickActions}
                onApplyField={onApplyAiField}
                onApplyAll={onApplyAiAll}
              />
            )}

            {onStatusChange && (
              <div className="card">
                <div className="card-header">
                  <span style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 700, fontSize: '14px' }}>
                    <SlidersHorizontal size={15} color="var(--primary)" /> Publishing Settings
                  </span>
                </div>
                <div className="card-body">
                  <div className="form-group" style={{ marginBottom: sidebarExtra ? '14px' : 0 }}>
                    <label className="form-label">Visibility / Status</label>
                    <select
                      className="form-control"
                      value={status}
                      onChange={(e) => onStatusChange(e.target.value)}
                    >
                      {statusOptions.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  {sidebarExtra}
                </div>
              </div>
            )}

            {onFeaturedImageChange && (
              <div className="card">
                <div className="card-header">
                  <span style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 700, fontSize: '14px' }}>
                    <ImageIcon size={15} color="var(--primary)" /> {featuredImageLabel}
                  </span>
                </div>
                <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  {featuredImage ? (
                    <div
                      style={{
                        borderRadius: 'var(--radius-sm)',
                        overflow: 'hidden',
                        border: '1px solid var(--border)',
                        height: '160px',
                        background: 'var(--bg-canvas)',
                      }}
                    >
                      <img
                        src={resolveMediaUrl(featuredImage)}
                        alt="Featured preview"
                        style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                      />
                    </div>
                  ) : (
                    <div
                      style={{
                        height: '120px',
                        borderRadius: 'var(--radius-sm)',
                        border: '1px dashed var(--border)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        color: 'var(--text-subtle)',
                        fontSize: '12.5px',
                      }}
                    >
                      No media selected
                    </div>
                  )}

                  <input
                    type="text"
                    className="form-control"
                    placeholder="Paste URL or select from library..."
                    value={featuredImage || ''}
                    onChange={(e) => onFeaturedImageChange(e.target.value)}
                  />
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm w-full"
                    onClick={() => setPickerOpen(true)}
                  >
                    <ImageIcon size={14} /> Browse Media Library
                  </button>

                  {aiModuleKey && onApplyAiAll && (
                    <AiImageAnalyzeButton
                      moduleKey={aiModuleKey}
                      imageUrl={featuredImage || ''}
                      currentFields={aiCurrentFields}
                      onApplySuggestions={onApplyAiAll}
                      label={aiImageAnalyzeLabel}
                    />
                  )}
                </div>
              </div>
            )}

            {!onStatusChange && sidebarExtra}
          </div>
        </div>
      )}

      {onFeaturedImageChange && (
        <MediaPickerModal
          isOpen={pickerOpen}
          onClose={() => setPickerOpen(false)}
          onSelect={(url) => {
            onFeaturedImageChange(url);
            setPickerOpen(false);
          }}
        />
      )}
    </form>
  );
}
