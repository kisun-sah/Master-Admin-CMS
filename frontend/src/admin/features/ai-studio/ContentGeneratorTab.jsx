import React, { useState, useEffect } from 'react';
import {
  FolderKanban,
  Package,
  BookOpen,
  Sliders,
  FileText,
  Briefcase,
  Image as ImageIcon,
  ShieldCheck,
  CheckCircle2,
  Wand2,
} from 'lucide-react';
import { api, resolveMediaUrl } from '../../lib/api.js';
import { MediaPickerModal } from '../../components/common/MediaPickerModal.jsx';

const GENERATOR_MODULES = [
  { key: 'project', label: 'Project', desc: 'Portfolio showcase project', icon: FolderKanban },
  { key: 'product', label: 'Product', desc: 'Digital or physical product', icon: Package },
  { key: 'blog', label: 'Blog Post', desc: 'Editorial article & SEO', icon: BookOpen },
  { key: 'slider', label: 'Slider', desc: 'Homepage hero banner', icon: Sliders },
  { key: 'page', label: 'Page', desc: 'CMS landing or info page', icon: FileText },
  { key: 'service', label: 'Service', desc: 'Service offering page', icon: Briefcase },
];

export function ContentGeneratorTab() {
  const [selectedModule, setSelectedModule] = useState('project');
  const [schemaInfo, setSchemaInfo] = useState(null);
  const [loadingSchema, setLoadingSchema] = useState(false);
  const [instruction, setInstruction] = useState('');
  const [selectedImage, setSelectedImage] = useState('');
  const [isMediaOpen, setIsMediaOpen] = useState(false);

  useEffect(() => {
    let active = true;
    async function loadSchema() {
      try {
        setLoadingSchema(true);
        const res = await api.get(`/ai/schemas/${selectedModule}`);
        if (active && res.success) {
          setSchemaInfo(res.data);
        }
      } catch {
        if (active) setSchemaInfo(null);
      } finally {
        if (active) setLoadingSchema(false);
      }
    }
    loadSchema();
    return () => {
      active = false;
    };
  }, [selectedModule]);

  return (
    <div style={{ display: 'grid', gridTemplateColumns: '230px minmax(0, 1fr)', gap: '18px' }}>
      {/* Left: Module Selector */}
      <div className="card" style={{ padding: '14px' }}>
        <div style={{ fontSize: '12px', fontWeight: 700, color: 'var(--text-muted)', marginBottom: '10px', textTransform: 'uppercase' }}>
          Select Target Module
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
          {GENERATOR_MODULES.map((mod) => {
            const Icon = mod.icon;
            const active = selectedModule === mod.key;
            return (
              <button
                key={mod.key}
                type="button"
                onClick={() => setSelectedModule(mod.key)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px',
                  padding: '10px 12px',
                  borderRadius: 'var(--radius-sm)',
                  border: active ? '1px solid var(--primary)' : '1px solid transparent',
                  background: active ? 'var(--primary-light)' : 'transparent',
                  color: active ? 'var(--primary)' : 'var(--text-main)',
                  textAlign: 'left',
                  cursor: 'pointer',
                }}
              >
                <Icon size={17} />
                <div>
                  <div style={{ fontSize: '13px', fontWeight: 600 }}>{mod.label}</div>
                  <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>{mod.desc}</div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Right: Schema-Aware Workspace */}
      <div className="card" style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
          <div>
            <h3 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Wand2 size={18} color="#7C3AED" /> AI Content Generator — {schemaInfo?.label || selectedModule}
            </h3>
            <p style={{ fontSize: '12.5px', color: 'var(--text-muted)', marginTop: '2px' }}>
              Schema-aware draft workspace enforcing field validation and explicit admin approval before writing.
            </p>
          </div>
          <span className="badge badge-info">
            <ShieldCheck size={12} /> Approval Required
          </span>
        </div>

        {/* Instruction */}
        <div className="form-group" style={{ marginBottom: 0 }}>
          <label className="form-label">Describe What You Want to Create</label>
          <textarea
            rows={3}
            className="form-control"
            placeholder={`e.g. Create a ${selectedModule} entry with complete descriptions, SEO metadata, and structured fields...`}
            value={instruction}
            onChange={(e) => setInstruction(e.target.value)}
          />
        </div>

        {/* Optional Image Reference */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
          <button type="button" className="btn btn-secondary" onClick={() => setIsMediaOpen(true)}>
            <ImageIcon size={15} /> {selectedImage ? 'Change Reference Image' : 'Attach Image from Media Library'}
          </button>
          {selectedImage && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <img
                src={resolveMediaUrl(selectedImage)}
                alt="Selected reference"
                style={{ width: '56px', height: '40px', objectFit: 'cover', borderRadius: '6px', border: '1px solid var(--border)' }}
              />
              <button
                type="button"
                className="btn btn-outline-danger btn-sm"
                onClick={() => setSelectedImage('')}
              >
                Remove
              </button>
            </div>
          )}
        </div>

        {/* Live Module Schema Contract Preview */}
        <div
          style={{
            border: '1px solid var(--border)',
            borderRadius: 'var(--radius-md)',
            padding: '14px 16px',
            background: 'var(--bg-canvas)',
          }}
        >
          <div style={{ fontSize: '12.5px', fontWeight: 700, color: 'var(--text-main)', marginBottom: '8px' }}>
            Live Backend Schema Loaded ({selectedModule})
          </div>
          {loadingSchema ? (
            <div style={{ fontSize: '12.5px', color: 'var(--text-muted)' }}>Loading schema fields...</div>
          ) : schemaInfo ? (
            <div style={{ display: 'grid', gap: '8px', fontSize: '12.5px' }}>
              <div>
                <strong>Required Fields:</strong>{' '}
                {schemaInfo.requiredFields?.join(', ')}
              </div>
              <div>
                <strong>Schema Fields:</strong>{' '}
                <span style={{ color: 'var(--text-muted)' }}>{schemaInfo.fields?.join(', ')}</span>
              </div>
              {schemaInfo.referenceData?.categories?.length > 0 && (
                <div>
                  <strong>Available Categories:</strong>{' '}
                  <span style={{ color: 'var(--text-muted)' }}>
                    {schemaInfo.referenceData.categories.join(', ')}
                  </span>
                </div>
              )}
            </div>
          ) : (
            <div style={{ fontSize: '12.5px', color: 'var(--text-muted)' }}>
              You do not have read permissions for this module schema.
            </div>
          )}
        </div>

        {/* Phase 5 Execution Boundary Notice */}
        <div
          style={{
            padding: '12px 14px',
            borderRadius: 'var(--radius-sm)',
            background: 'rgba(59, 102, 212, 0.08)',
            border: '1px solid rgba(59, 102, 212, 0.25)',
            fontSize: '12.5px',
            color: 'var(--text-main)',
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
          }}
        >
          <CheckCircle2 size={18} color="var(--primary)" />
          <span>
            <strong>Phase 4 Read-Only Mode Active:</strong> Schema inspection & image attachment are live. Full draft generation, editable preview cards, and approval-gated writes activate in <strong>Phase 5</strong>.
          </span>
        </div>
      </div>

      <MediaPickerModal
        isOpen={isMediaOpen}
        onClose={() => setIsMediaOpen(false)}
        onSelect={(url) => {
          setSelectedImage(url);
          setIsMediaOpen(false);
        }}
        currentUrl={selectedImage}
      />
    </div>
  );
}
