import React, { useState, useEffect } from 'react';
import { Save, ShieldCheck, CheckCircle2, AlertTriangle, RefreshCw } from 'lucide-react';
import { api } from '../../lib/api.js';
import { useAuth } from '../../context/AuthContext.jsx';

export function AiSettingsTab({ onSettingsUpdated }) {
  const { addToast, hasPermission } = useAuth();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [geminiStatus, setGeminiStatus] = useState({});
  const [testResult, setTestResult] = useState(null);

  const [form, setForm] = useState({
    activeModel: 'gemini-flash-latest',
    systemInstruction: '',
    temperature: 0.4,
    maxOutputTokens: 2048,
    enabledModules: ['project', 'product', 'blog', 'slider', 'page', 'service', 'media'],
  });

  const canModify = hasPermission('settings:update');

  useEffect(() => {
    async function load() {
      try {
        setLoading(true);
        const res = await api.get('/ai/settings');
        if (res.success) {
          setGeminiStatus(res.data.geminiStatus || {});
          const s = res.data.settings || {};
          setForm({
            activeModel: s.activeModel || 'gemini-2.5-flash',
            systemInstruction: s.systemInstruction || '',
            temperature: s.temperature ?? 0.4,
            maxOutputTokens: s.maxOutputTokens ?? 2048,
            enabledModules: s.enabledModules || [],
          });
        }
      } catch (err) {
        addToast(err.message, 'error');
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      setSaving(true);
      const res = await api.put('/ai/settings', form);
      if (res.success) {
        setGeminiStatus(res.data.geminiStatus || {});
        addToast('AI Studio settings saved.', 'success');
        onSettingsUpdated?.();
      }
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleTest = async () => {
    try {
      setTesting(true);
      setTestResult(null);
      const res = await api.post('/ai/settings/test', { model: form.activeModel });
      if (res.success) {
        setTestResult({ ok: true, ...res.data });
        addToast(`Gemini connected (${res.data.latencyMs}ms)`, 'success');
      }
    } catch (err) {
      setTestResult({ ok: false, message: err.message });
      addToast(err.message, 'error');
    } finally {
      setTesting(false);
    }
  };

  if (loading) {
    return <div style={{ padding: '32px', color: 'var(--text-muted)' }}>Loading AI configuration...</div>;
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
      {/* Server Key & Connection Diagnostics */}
      <div className="card" style={{ padding: '20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px' }}>
        <div>
          <h3 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            {geminiStatus.configured ? <CheckCircle2 size={18} color="var(--success)" /> : <AlertTriangle size={18} color="var(--warning)" />}
            Gemini Server Integration Status
          </h3>
          <p style={{ fontSize: '13px', color: 'var(--text-muted)', marginTop: '4px' }}>
            {geminiStatus.configured
              ? `GEMINI_API_KEY is configured securely on the backend (Active Default: ${geminiStatus.defaultModel}).`
              : 'GEMINI_API_KEY is not set in server/.env. Add it on the backend to enable live AI generation.'}
          </p>
          {testResult && (
            <div style={{ marginTop: '8px', fontSize: '12.5px', color: testResult.ok ? 'var(--success)' : 'var(--danger)' }}>
              {testResult.ok
                ? `Connection verified via ${testResult.model} (${testResult.latencyMs}ms)`
                : `Connection test failed: ${testResult.message}`}
            </div>
          )}
        </div>

        <button type="button" className="btn btn-secondary" onClick={handleTest} disabled={testing || !canModify}>
          <RefreshCw size={15} className={testing ? 'animate-spin' : ''} />
          {testing ? 'Testing...' : 'Test Gemini Connection'}
        </button>
      </div>

      {/* Model & Guardrail Settings Form */}
      <form className="card" style={{ padding: '20px' }} onSubmit={handleSave}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', flexWrap: 'wrap', gap: '10px' }}>
          <h3 className="card-title">Model & Governance Policy</h3>
          <span className="badge badge-success">
            <ShieldCheck size={12} /> Mandatory Write Approval: Enforced
          </span>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '16px' }}>
          <div className="form-group">
            <label className="form-label">Active Gemini Model</label>
            <select
              className="form-control"
              value={form.activeModel}
              onChange={(e) => setForm({ ...form, activeModel: e.target.value })}
              disabled={!canModify}
            >
              <option value="gemini-flash-latest">gemini-flash-latest (Recommended Latest Flash)</option>
              <option value="gemini-flash-lite-latest">gemini-flash-lite-latest (Ultra-Fast Low-Latency)</option>
              <option value="gemini-pro-latest">gemini-pro-latest (Latest Pro Reasoning)</option>
              <option value="gemini-3-flash-preview">gemini-3-flash-preview (Gemini 3 Preview)</option>
            </select>
          </div>

          <div className="form-group">
            <label className="form-label">Temperature ({form.temperature})</label>
            <input
              type="range"
              min="0"
              max="1"
              step="0.1"
              className="form-control"
              value={form.temperature}
              onChange={(e) => setForm({ ...form, temperature: Number(e.target.value) })}
              disabled={!canModify}
            />
          </div>

          <div className="form-group">
            <label className="form-label">Max Output Tokens</label>
            <input
              type="number"
              min="256"
              max="8192"
              className="form-control"
              value={form.maxOutputTokens}
              onChange={(e) => setForm({ ...form, maxOutputTokens: Number(e.target.value) })}
              disabled={!canModify}
            />
          </div>
        </div>

        <div className="form-group">
          <label className="form-label">Safe Global System Instructions</label>
          <textarea
            rows={3}
            className="form-control"
            value={form.systemInstruction}
            onChange={(e) => setForm({ ...form, systemInstruction: e.target.value })}
            disabled={!canModify}
          />
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
          <button type="submit" className="btn btn-primary" disabled={saving || !canModify}>
            <Save size={15} /> {saving ? 'Saving...' : 'Save AI Settings'}
          </button>
        </div>
      </form>
    </div>
  );
}
