import React, { useState, useRef, useEffect } from 'react';
import { Bot, Send, Sparkles, X, Maximize2, Wand2, Loader2 } from 'lucide-react';
import { api } from '../../lib/api.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { AiTaskApprovalCard } from './AiTaskApprovalCard.jsx';

const QUICK_PROMPTS = [
  'Find all published blogs',
  'Show me all draft projects',
  'Create a new popup announcing our services',
];

export function GlobalAiAssistantDock({ isOpen, onClose, onNavigate, inline = false, activeContext = null }) {
  const { addToast } = useAuth();
  const [conversationId, setConversationId] = useState(null);
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      content:
        'Hi! I am your KBR CRM AI Assistant. Ask for live CRM queries, or instruct me to create, update, or delete records with your explicit approval.',
    },
  ]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const endRef = useRef(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  if (!isOpen && !inline) return null;

  const handleSend = async (customText) => {
    const text = (customText ?? input).trim();
    if (!text || sending) return;

    setInput('');
    setMessages((prev) => [...prev, { role: 'user', content: text }]);
    setSending(true);

    try {
      const res = await api.post('/ai/assistant/chat', {
        conversationId,
        message: text,
        activeContext,
      });
      if (res.success && res.data) {
        if (res.data.conversation?._id) {
          setConversationId(res.data.conversation._id);
        }
        setMessages((prev) => [
          ...prev,
          {
            role: 'assistant',
            content: res.data.reply,
            toolsUsed: res.data.toolsUsed || [],
            pendingAction: res.data.pendingAction || null,
          },
        ]);
      }
    } catch (err) {
      addToast(err.message || 'AI Assistant could not respond right now.', 'error');
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: `Request could not be completed: ${err.message || 'Service unavailable.'}`,
          isError: true,
        },
      ]);
    } finally {
      setSending(false);
    }
  };

  const containerStyle = inline
    ? {
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        minHeight: '540px',
        background: 'var(--surface)',
        border: '1px solid var(--border)',
        borderRadius: 'var(--radius-lg)',
        overflow: 'hidden',
        boxShadow: 'var(--shadow-sm)',
      }
    : {
        width: '360px',
        maxWidth: '100vw',
        background: 'var(--surface)',
        borderLeft: '1px solid var(--border)',
        display: 'flex',
        flexDirection: 'column',
        height: '100vh',
        position: 'sticky',
        top: 0,
        zIndex: 45,
        flexShrink: 0,
      };

  return (
    <aside style={containerStyle} aria-label="AI Assistant Panel">
      {/* Header */}
      <div
        style={{
          padding: '14px 16px',
          background: 'linear-gradient(135deg, #3B66D4 0%, #7C3AED 100%)',
          color: '#FFFFFF',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '8px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <div
            style={{
              width: '32px',
              height: '32px',
              borderRadius: '8px',
              background: 'rgba(255,255,255,0.18)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Sparkles size={17} />
          </div>
          <div>
            <div style={{ fontSize: '14px', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '6px' }}>
              <span>AI Assistant</span>
              <span
                style={{
                  fontSize: '10px',
                  fontWeight: 600,
                  background: 'rgba(16, 185, 129, 0.22)',
                  color: '#D1FAE5',
                  padding: '1px 7px',
                  borderRadius: '999px',
                }}
              >
                Online
              </span>
            </div>
            <div style={{ fontSize: '11px', opacity: 0.88 }}>
              Context-aware Gemini CRM Copilot
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
          <button
            type="button"
            onClick={() => onNavigate && onNavigate('ai-assistant')}
            title="Open Full AI Assistant"
            style={{
              background: 'rgba(255,255,255,0.16)',
              border: 'none',
              color: '#FFFFFF',
              borderRadius: '6px',
              padding: '5px',
              cursor: 'pointer',
              display: 'flex',
            }}
          >
            <Maximize2 size={14} />
          </button>
          {!inline && onClose && (
            <button
              type="button"
              onClick={onClose}
              title="Close Panel"
              style={{
                background: 'rgba(255,255,255,0.16)',
                border: 'none',
                color: '#FFFFFF',
                borderRadius: '6px',
                padding: '5px',
                cursor: 'pointer',
                display: 'flex',
              }}
            >
              <X size={14} />
            </button>
          )}
        </div>
      </div>

      {/* Messages Feed */}
      <div
        style={{
          flex: 1,
          overflowY: 'auto',
          padding: '14px',
          display: 'flex',
          flexDirection: 'column',
          gap: '10px',
          background: 'var(--bg-canvas)',
        }}
      >
        {messages.map((msg, idx) => (
          <div
            key={idx}
            style={{
              alignSelf: msg.role === 'user' ? 'flex-end' : 'flex-start',
              maxWidth: '90%',
              background:
                msg.role === 'user'
                  ? 'linear-gradient(135deg, #3B66D4, #5B4CE6)'
                  : msg.isError
                    ? 'var(--danger-bg)'
                    : 'var(--surface)',
              color: msg.role === 'user' ? '#FFFFFF' : msg.isError ? 'var(--danger)' : 'var(--text-main)',
              border: msg.role === 'user' ? 'none' : '1px solid var(--border)',
              padding: '10px 12px',
              borderRadius: '12px',
              fontSize: '12.5px',
              lineHeight: 1.5,
              whiteSpace: 'pre-wrap',
            }}
          >
            {msg.content}
            {msg.pendingAction && <AiTaskApprovalCard initialTask={msg.pendingAction} compact />}
            {msg.toolsUsed?.length > 0 && (
              <div style={{ marginTop: '6px', display: 'flex', flexWrap: 'wrap', gap: '4px' }}>
                {msg.toolsUsed.map((t, i) => (
                  <span
                    key={i}
                    style={{
                      fontSize: '10px',
                      padding: '1px 6px',
                      borderRadius: '999px',
                      background: 'var(--primary-light)',
                      color: 'var(--primary)',
                    }}
                  >
                    {t}
                  </span>
                ))}
              </div>
            )}
          </div>
        ))}
        {sending && (
          <div
            style={{
              alignSelf: 'flex-start',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              fontSize: '12px',
              color: 'var(--text-muted)',
              padding: '8px 12px',
              background: 'var(--surface)',
              borderRadius: '10px',
              border: '1px solid var(--border)',
            }}
          >
            <Loader2 size={14} style={{ animation: 'spin 1s linear infinite' }} />
            <span>Querying authorized CRM context...</span>
          </div>
        )}
        <div ref={endRef} />
      </div>

      {/* Footer Input & Quick Chips */}
      <div style={{ padding: '12px', borderTop: '1px solid var(--border)', background: 'var(--surface)' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginBottom: '10px' }}>
          {QUICK_PROMPTS.map((qp) => (
            <button
              key={qp}
              type="button"
              onClick={() => handleSend(qp)}
              disabled={sending}
              style={{
                fontSize: '11px',
                padding: '4px 8px',
                borderRadius: '999px',
                border: '1px solid var(--border)',
                background: 'var(--bg-canvas)',
                color: 'var(--text-muted)',
                cursor: 'pointer',
              }}
            >
              {qp}
            </button>
          ))}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSend();
          }}
          style={{ display: 'flex', gap: '8px', alignItems: 'center' }}
        >
          <input
            type="text"
            className="form-control"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask anything about your CRM..."
            style={{ fontSize: '12.5px', padding: '8px 10px' }}
          />
          <button
            type="submit"
            disabled={sending || !input.trim()}
            className="btn btn-primary btn-sm"
            style={{
              padding: '8px 10px',
              background: 'linear-gradient(135deg, #3B66D4, #7C3AED)',
              borderColor: 'transparent',
            }}
            aria-label="Send prompt"
          >
            <Send size={15} />
          </button>
        </form>

        <div style={{ marginTop: '8px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <button
            type="button"
            onClick={() => onNavigate && onNavigate('ai-generator')}
            style={{
              background: 'transparent',
              border: 'none',
              color: 'var(--primary)',
              fontSize: '11.5px',
              fontWeight: 600,
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '4px',
            }}
          >
            <Wand2 size={12} /> Open Schema Draft Generator
          </button>
          <span style={{ fontSize: '10.5px', color: 'var(--text-subtle)' }}>Approval-gated writes</span>
        </div>
      </div>
    </aside>
  );
}
