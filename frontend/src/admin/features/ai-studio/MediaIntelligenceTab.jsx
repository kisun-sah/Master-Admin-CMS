import React, { useState, useEffect } from 'react';
import {
  Search,
  Sparkles,
  Image as ImageIcon,
  Check,
  Loader2,
  Save,
  Film,
  FileText,
} from 'lucide-react';
import { api, resolveMediaUrl } from '../../lib/api.js';
import { useAuth } from '../../context/AuthContext.jsx';

export function MediaIntelligenceTab() {
  const { addToast } = useAuth();
  const [assets, setAssets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('image');
  const [selectedAsset, setSelectedAsset] = useState(null);

  const [contextHint, setContextHint] = useState('');
  const [analyzing, setAnalyzing] = useState(false);
  const [analysis, setAnalysis] = useState(null);
  const [applyingAlt, setApplyingAlt] = useState(false);

  const fetchMedia = async () => {
    try {
      setLoading(true);
      const res = await api.get('/media', { page: 1, limit: 24, search, type: typeFilter });
      if (res.success) {
        setAssets(res.data || []);
        if (!selectedAsset && res.data?.length > 0) {
          setSelectedAsset(res.data[0]);
        }
      }
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMedia();
  }, [search, typeFilter]);

  const handleAnalyze = async () => {
    if (!selectedAsset) return;
    try {
      setAnalyzing(true);
      setAnalysis(null);
      const res = await api.post('/ai/media/analyze', {
        mediaId: selectedAsset._id,
        contextHint,
      });
      if (res.success && res.data?.analysis) {
        setAnalysis(res.data.analysis);
        addToast('Media analyzed successfully.', 'success');
      }
    } catch (err) {
      addToast(err.message || 'Media analysis failed', 'error');
    } finally {
      setAnalyzing(false);
    }
  };

  const handleApplyMetadataToAsset = async () => {
    if (!selectedAsset || !analysis) return;
    try {
      setApplyingAlt(true);
      const res = await api.put(`/media/${selectedAsset._id}`, {
        altText: analysis.suggestedAltText,
        caption: analysis.suggestedDescription,
      });
      if (res.success) {
        setSelectedAsset(res.data);
        setAssets((prev) => prev.map((a) => (a._id === res.data._id ? res.data : a)));
        addToast('Saved AI-suggested alt text and caption to Media Asset.', 'success');
      }
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setApplyingAlt(false);
    }
  };

  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1.3fr) minmax(0, 1fr)', gap: '18px', alignItems: 'start' }}>
      {/* Left: Media Library Picker Grid */}
      <div className="card" style={{ padding: '18px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px', marginBottom: '14px' }}>
          <div>
            <h3 className="card-title">Media Library Explorer</h3>
            <p style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
              Select an asset to inspect alt text, title, category & placement
            </p>
          </div>
          <div style={{ display: 'flex', gap: '8px' }}>
            <div style={{ position: 'relative' }}>
              <Search size={14} style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-subtle)' }} />
              <input
                type="text"
                className="form-control"
                style={{ paddingLeft: '30px', fontSize: '12.5px', width: '170px' }}
                placeholder="Search media..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <select
              className="form-control"
              style={{ width: 'auto', fontSize: '12.5px' }}
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
            >
              <option value="all">All Types</option>
              <option value="image">Images</option>
              <option value="video">Videos</option>
              <option value="document">Documents</option>
            </select>
          </div>
        </div>

        {loading ? (
          <div style={{ padding: '40px', textAlign: 'center', color: 'var(--text-muted)' }}>Loading assets...</div>
        ) : assets.length === 0 ? (
          <div style={{ padding: '40px', textAlign: 'center', color: 'var(--text-muted)' }}>
            No matching media assets found. Upload assets in Media Library first.
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(115px, 1fr))', gap: '10px' }}>
            {assets.map((asset) => {
              const isSelected = selectedAsset?._id === asset._id;
              return (
                <div
                  key={asset._id}
                  onClick={() => {
                    setSelectedAsset(asset);
                    setAnalysis(null);
                  }}
                  style={{
                    border: isSelected ? '2px solid var(--primary)' : '1px solid var(--border)',
                    borderRadius: 'var(--radius-sm)',
                    overflow: 'hidden',
                    cursor: 'pointer',
                    background: 'var(--bg-canvas)',
                    position: 'relative',
                  }}
                >
                  <div style={{ height: '86px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    {asset.mediaType === 'image' ? (
                      <img
                        src={resolveMediaUrl(asset.url)}
                        alt={asset.altText || asset.originalName}
                        style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                      />
                    ) : asset.mediaType === 'video' ? (
                      <Film size={26} color="var(--primary)" />
                    ) : (
                      <FileText size={26} color="var(--text-muted)" />
                    )}
                  </div>
                  <div style={{ padding: '5px 7px', fontSize: '11px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {asset.originalName}
                  </div>
                  {isSelected && (
                    <span
                      style={{
                        position: 'absolute',
                        top: 5,
                        right: 5,
                        width: 18,
                        height: 18,
                        borderRadius: '50%',
                        background: 'var(--primary)',
                        color: '#FFF',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <Check size={12} />
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Right: AI Media Inspector */}
      <div className="card" style={{ padding: '18px' }}>
        <h3 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
          <Sparkles size={17} color="#7C3AED" /> Media Intelligence Inspector
        </h3>

        {!selectedAsset ? (
          <div style={{ padding: '32px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '13px' }}>
            <ImageIcon size={28} style={{ margin: '0 auto 8px', opacity: 0.5 }} />
            Select an asset on the left to analyze with Gemini.
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <div style={{ borderRadius: 'var(--radius-sm)', overflow: 'hidden', border: '1px solid var(--border)', background: 'var(--bg-canvas)', textAlign: 'center' }}>
              {selectedAsset.mediaType === 'image' ? (
                <img
                  src={resolveMediaUrl(selectedAsset.url)}
                  alt={selectedAsset.altText || selectedAsset.originalName}
                  style={{ maxHeight: '190px', maxWidth: '100%', objectFit: 'contain' }}
                />
              ) : (
                <div style={{ padding: '24px', color: 'var(--text-muted)' }}>{selectedAsset.originalName}</div>
              )}
            </div>

            <div style={{ fontSize: '12.5px', display: 'grid', gap: '4px' }}>
              <div><strong>File:</strong> {selectedAsset.originalName}</div>
              <div><strong>Current Alt Text:</strong> {selectedAsset.altText || <span style={{ color: 'var(--warning)' }}>(Missing)</span>}</div>
            </div>

            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label">Context Hint (Optional)</label>
              <input
                type="text"
                className="form-control"
                placeholder="e.g. Water tank product photo or ecommerce dashboard"
                value={contextHint}
                onChange={(e) => setContextHint(e.target.value)}
              />
            </div>

            <button
              type="button"
              className="btn btn-primary"
              onClick={handleAnalyze}
              disabled={analyzing}
            >
              {analyzing ? <Loader2 size={15} className="animate-spin" /> : <Sparkles size={15} />}
              {analyzing ? 'Inspecting Asset...' : 'Analyze with Gemini'}
            </button>

            {analysis && (
              <div
                style={{
                  border: '1px solid rgba(109, 40, 217, 0.3)',
                  borderRadius: 'var(--radius-sm)',
                  padding: '12px',
                  background: 'var(--bg-canvas)',
                  display: 'grid',
                  gap: '8px',
                  fontSize: '12.5px',
                }}
              >
                <div><strong>Suggested Title:</strong> {analysis.suggestedTitle}</div>
                <div><strong>Suggested Category:</strong> {analysis.suggestedCategory}</div>
                <div><strong>Suggested Alt Text:</strong> {analysis.suggestedAltText}</div>
                <div><strong>Description:</strong> {analysis.suggestedDescription}</div>
                <div><strong>Recommended Module:</strong> <span className="badge badge-info">{analysis.recommendedModule}</span></div>
                {analysis.tags?.length > 0 && (
                  <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap' }}>
                    {analysis.tags.map((t) => (
                      <span key={t} className="badge badge-neutral">#{t}</span>
                    ))}
                  </div>
                )}

                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={handleApplyMetadataToAsset}
                  disabled={applyingAlt}
                >
                  <Save size={14} /> {applyingAlt ? 'Saving...' : 'Save Alt Text & Caption to Media Asset'}
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
