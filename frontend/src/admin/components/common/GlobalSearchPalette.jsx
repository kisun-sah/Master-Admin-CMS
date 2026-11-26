import React, { useState, useEffect, useRef } from 'react';
import {
  Search,
  Sparkles,
  Bell,
  Shield,
  Menu,
  X,
  ArrowRight,
  LayoutDashboard,
} from 'lucide-react';
import { api } from '../../lib/api.js';
import { NAVIGATION_SECTIONS } from '../layout/Sidebar.jsx';

export function GlobalSearchPalette({ isOpen, onClose, onNavigate }) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const inputRef = useRef(null);

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 40);
    } else {
      setQuery('');
      setResults([]);
    }
  }, [isOpen]);

  useEffect(() => {
    const trimmed = query.trim();
    if (!isOpen || trimmed.length < 2) {
      setResults([]);
      return;
    }

    const timer = setTimeout(async () => {
      try {
        setLoading(true);
        const res = await api.get('/dashboard/search', { q: trimmed });
        if (res.success) {
          setResults(res.data || []);
        }
      } catch {
        setResults([]);
      } finally {
        setLoading(false);
      }
    }, 220);

    return () => clearTimeout(timer);
  }, [query, isOpen]);

  if (!isOpen) return null;

  const navMatches = [];
  const lower = query.trim().toLowerCase();
  if (lower) {
    NAVIGATION_SECTIONS.forEach((sec) => {
      sec.items.forEach((item) => {
        if (item.label.toLowerCase().includes(lower)) {
          navMatches.push({ key: item.key, label: item.label, section: sec.title });
        }
        item.submenus?.forEach((sub) => {
          if (sub.label.toLowerCase().includes(lower)) {
            navMatches.push({ key: sub.key, label: sub.label, section: `${sec.title} · ${item.label}` });
          }
        });
      });
    });
  }

  return (
    <div
      className="modal-overlay"
      style={{ alignItems: 'flex-start', paddingTop: '10vh', zIndex: 250 }}
      onClick={onClose}
    >
      <div
        className="card"
        style={{ width: '100%', maxWidth: '600px', overflow: 'hidden', boxShadow: 'var(--shadow-xl)' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
            padding: '14px 18px',
            borderBottom: '1px solid var(--border)',
          }}
        >
          <Search size={18} color="var(--primary)" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search projects, products, blogs, services, or admin pages..."
            style={{
              flex: 1,
              border: 'none',
              outline: 'none',
              background: 'transparent',
              color: 'var(--text-main)',
              fontSize: '14.5px',
            }}
          />
          <button type="button" className="btn-icon" onClick={onClose} aria-label="Close search">
            <X size={18} />
          </button>
        </div>

        <div style={{ maxHeight: '380px', overflowY: 'auto', padding: '12px' }}>
          {query.trim().length < 2 ? (
            <div style={{ padding: '20px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '13px' }}>
              Type at least 2 characters to search CRM records and modules (Ctrl+K)
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {navMatches.length > 0 && (
                <div>
                  <div style={{ fontSize: '11px', fontWeight: 700, color: 'var(--text-subtle)', padding: '0 8px 6px' }}>
                    NAVIGATION ROUTES
                  </div>
                  {navMatches.slice(0, 6).map((nav) => (
                    <button
                      key={nav.key}
                      type="button"
                      className="btn btn-secondary w-full"
                      style={{ justifyContent: 'space-between', marginBottom: '4px', textAlign: 'left' }}
                      onClick={() => {
                        onNavigate(nav.key);
                        onClose();
                      }}
                    >
                      <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <LayoutDashboard size={14} color="var(--primary)" />
                        <span>{nav.label}</span>
                      </span>
                      <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>{nav.section}</span>
                    </button>
                  ))}
                </div>
              )}

              <div>
                <div style={{ fontSize: '11px', fontWeight: 700, color: 'var(--text-subtle)', padding: '0 8px 6px' }}>
                  CRM RECORDS {loading ? '(Searching...)' : ''}
                </div>
                {results.length === 0 && !loading ? (
                  <div style={{ padding: '12px 8px', fontSize: '13px', color: 'var(--text-muted)' }}>
                    No matching CRM records found.
                  </div>
                ) : (
                  results.map((item) => (
                    <button
                      key={`${item.moduleKey}-${item.id}`}
                      type="button"
                      className="btn btn-secondary w-full"
                      style={{ justifyContent: 'space-between', marginBottom: '4px', textAlign: 'left' }}
                      onClick={() => {
                        onNavigate(item.editRouteKey || item.routeKey);
                        onClose();
                      }}
                    >
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontWeight: 600, fontSize: '13px' }}>{item.title}</div>
                        <div style={{ fontSize: '11.5px', color: 'var(--text-muted)' }}>
                          {item.moduleKey.toUpperCase()} · {item.subtitle}
                        </div>
                      </div>
                      <ArrowRight size={14} color="var(--text-muted)" />
                    </button>
                  ))
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
