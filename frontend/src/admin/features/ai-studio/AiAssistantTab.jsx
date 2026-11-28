import React, { useState, useEffect, useRef } from 'react';
import {
  Send,
  Plus,
  Trash2,
  Image as ImageIcon,
  Bot,
  Sparkles,
  Loader2,
  Wrench,
  X,
} from 'lucide-react';
import { api, resolveMediaUrl } from '../../lib/api.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { MediaPickerModal } from '../../components/common/MediaPickerModal.jsx';
import { AiTaskApprovalCard } from '../../components/common/AiTaskApprovalCard.jsx';

const SUGGESTED_PROMPTS = [
  'Find all published blogs and show how many products are available.',
  'Show me all draft projects.',
  'Create a new popup announcing our latest enterprise service.',
  'Create five FAQs based on our services.',
];

export function AiAssistantTab() {
  const { addToast } = useAuth();
  const [conversations, setConversations] = useState([]);
  const [activeConvo, setActiveConvo] = useState(null);
  const [loadingList, setLoadingList] = useState(true);
  const [sending, setSending] = useState(false);

  const [input, setInput] = useState('');
  const [attachments, setAttachments] = useState([]);
  const [isMediaOpen, setIsMediaOpen] = useState(false);
  const messagesEndRef = useRef(null);

  const fetchConversations = async () => {
    try {
      setLoadingList(true);
      const res = await api.get('/ai/conversations');
      if (res.success) {
        setConversations(res.data || []);
      }
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setLoadingList(false);
    }
  };

  useEffect(() => {
    fetchConversations();
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [activeConvo?.messages?.length]);

  const handleSelectConversation = async (id) => {
    try {
      const res = await api.get(`/ai/conversations/${id}`);
      if (res.success) setActiveConvo(res.data);
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  const handleDeleteConversation = async (id, e) => {
    e.stopPropagation();
    try {
      await api.delete(`/ai/conversations/${id}`);
      if (activeConvo?._id === id) setActiveConvo(null);
      fetchConversations();
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  const handleSend = async (customText) => {
    const textToSend = typeof customText === 'string' ? customText : input;
    if (!textToSend.trim() && attachments.length === 0) return;

    try {
      setSending(true);
      const res = await api.post('/ai/assistant/chat', {
        conversationId: activeConvo?._id || null,
        message: textToSend,
        attachments,
      });
      if (res.success && res.data?.conversation) {
        setActiveConvo(res.data.conversation);
        setInput('');
        setAttachments([]);
        fetchConversations();
      }
    } catch (err) {
      addToast(err.message || 'Failed to get AI response', 'error');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="form-page-grid" style={{ display: 'grid', gridTemplateColumns: '260px minmax(0, 1fr)', gap: '16px', minHeight: '580px' }}>
      {/* Left Sidebar: Chat History */}
      <div className="card" style={{ display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
        <div style={{ padding: '14px', borderBottom: '1px solid var(--border)' }}>
          <button
            type="button"
            className="btn btn-primary"
            style={{ width: '100%', justifyContent: 'center' }}
            onClick={() => {
              setActiveConvo(null);
              setAttachments([]);
            }}
          >
            <Plus size={16} /> New Chat
          </button>
        </div>

        <div style={{ flex: 1, overflowY: 'auto', padding: '10px' }}>
          {loadingList ? (
            <p style={{ fontSize: '12.5px', color: 'var(--text-muted)', padding: '12px' }}>Loading history...</p>
          ) : conversations.length === 0 ? (
            <p style={{ fontSize: '12.5px', color: 'var(--text-muted)', padding: '12px' }}>
              No saved conversations yet.
            </p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              {conversations.map((c) => {
                const isSelected = activeConvo?._id === c._id;
                return (
                  <div
                    key={c._id}
                    onClick={() => handleSelectConversation(c._id)}
                    style={{
                      padding: '10px',
                      borderRadius: 'var(--radius-sm)',
                      cursor: 'pointer',
                      border: isSelected ? '1px solid var(--primary)' : '1px solid transparent',
                      background: isSelected ? 'var(--primary-light)' : 'var(--bg-canvas)',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'flex-start',
                      gap: '6px',
                    }}
                  >
                    <div style={{ minWidth: 0, flex: 1 }}>
                      <div
                        style={{
                          fontSize: '12.5px',
                          fontWeight: 600,
                          color: 'var(--text-main)',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {c.title}
                      </div>
                      <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '2px' }}>
                        {c.messageCount} msgs • {new Date(c.lastActiveAt).toLocaleDateString()}
                      </div>
                    </div>
                    <button
                      type="button"
                      className="btn-icon"
                      style={{ width: '24px', height: '24px', padding: 0 }}
                      onClick={(e) => handleDeleteConversation(c._id, e)}
                      title="Delete Chat"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Main Chat Panel */}
      <div className="card" style={{ display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
        <div
          className="card-header"
          style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '14px 18px' }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div
              style={{
                width: '34px',
                height: '34px',
                borderRadius: '50%',
                background: 'linear-gradient(135deg, #3B66D4 0%, #6D28D9 100%)',
                color: '#FFFFFF',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Bot size={18} />
            </div>
            <div>
              <h3 className="card-title" style={{ fontSize: '15px' }}>CRM AI Assistant</h3>
              <p style={{ fontSize: '11.5px', color: 'var(--text-muted)' }}>
                Permission-scoped queries & approval-gated CRUD powered by Gemini
              </p>
            </div>
          </div>
          <span className="badge badge-info">Approval-Gated CRUD</span>
        </div>

        {/* Messages Stream */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '18px', maxHeight: '420px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
          {!activeConvo || activeConvo.messages?.length === 0 ? (
            <div style={{ margin: 'auto', maxWidth: '520px', textAlign: 'center', padding: '24px 12px' }}>
              <Sparkles size={32} color="#6D28D9" style={{ margin: '0 auto 10px' }} />
              <h4 style={{ fontSize: '16px', fontWeight: 700, color: 'var(--text-main)', marginBottom: '6px' }}>
                Ask anything about your CRM
              </h4>
              <p style={{ fontSize: '13px', color: 'var(--text-muted)', marginBottom: '16px' }}>
                Every response checks your real authorized database collections and never invents counts or records.
              </p>
              <div style={{ display: 'grid', gap: '8px', textAlign: 'left' }}>
                {SUGGESTED_PROMPTS.map((q) => (
                  <button
                    key={q}
                    type="button"
                    className="btn btn-secondary"
                    style={{ justifyContent: 'flex-start', fontSize: '12.5px', padding: '8px 12px', textAlign: 'left' }}
                    onClick={() => handleSend(q)}
                    disabled={sending}
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            activeConvo.messages.map((msg, idx) => {
              const isUser = msg.role === 'user';
              return (
                <div
                  key={msg._id || idx}
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: isUser ? 'flex-end' : 'flex-start',
                  }}
                >
                  <div
                    style={{
                      maxWidth: '82%',
                      padding: '12px 14px',
                      borderRadius: '12px',
                      background: isUser ? 'var(--primary)' : 'var(--bg-canvas)',
                      color: isUser ? '#FFFFFF' : 'var(--text-main)',
                      border: isUser ? 'none' : '1px solid var(--border)',
                      fontSize: '13.5px',
                      lineHeight: 1.55,
                      whiteSpace: 'pre-wrap',
                    }}
                  >
                    {msg.attachments?.length > 0 && (
                      <div style={{ display: 'flex', gap: '8px', marginBottom: '8px', flexWrap: 'wrap' }}>
                        {msg.attachments.map((att, i) => (
                          <img
                            key={i}
                            src={resolveMediaUrl(att.url)}
                            alt={att.name || 'Attachment'}
                            style={{ width: '90px', height: '64px', objectFit: 'cover', borderRadius: '6px' }}
                          />
                        ))}
                      </div>
                    )}
                    {msg.content}
                    {!isUser && msg.draftActivityId && typeof msg.draftActivityId === 'object' && (
                      <AiTaskApprovalCard
                        initialTask={msg.draftActivityId}
                        onResolved={() => activeConvo?._id && handleSelectConversation(activeConvo._id)}
                      />
                    )}
                  </div>

                  {!isUser && msg.toolsUsed?.length > 0 && (
                    <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', marginTop: '4px' }}>
                      {msg.toolsUsed.map((t, i) => (
                        <span
                          key={i}
                          style={{
                            fontSize: '11px',
                            color: 'var(--text-muted)',
                            background: 'var(--surface-hover)',
                            padding: '2px 7px',
                            borderRadius: '999px',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '4px',
                          }}
                        >
                          <Wrench size={10} /> {t}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              );
            })
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Attachments Preview & Composer */}
        <div style={{ borderTop: '1px solid var(--border)', padding: '12px 16px', background: 'var(--surface)' }}>
          {attachments.length > 0 && (
            <div style={{ display: 'flex', gap: '8px', marginBottom: '10px', flexWrap: 'wrap' }}>
              {attachments.map((att, idx) => (
                <div
                  key={idx}
                  style={{
                    position: 'relative',
                    border: '1px solid var(--border)',
                    borderRadius: '6px',
                    padding: '4px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                    background: 'var(--bg-canvas)',
                  }}
                >
                  <img
                    src={resolveMediaUrl(att.url)}
                    alt="Attachment"
                    style={{ width: '36px', height: '36px', objectFit: 'cover', borderRadius: '4px' }}
                  />
                  <button
                    type="button"
                    className="btn-icon"
                    style={{ width: '20px', height: '20px', padding: 0 }}
                    onClick={() => setAttachments((prev) => prev.filter((_, i) => i !== idx))}
                  >
                    <X size={12} />
                  </button>
                </div>
              ))}
            </div>
          )}

          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSend();
            }}
            style={{ display: 'flex', gap: '8px', alignItems: 'center' }}
          >
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setIsMediaOpen(true)}
              title="Attach image from Media Library or upload"
              disabled={sending}
            >
              <ImageIcon size={16} />
            </button>
            <input
              type="text"
              className="form-control"
              placeholder="Ask about your CRM data, SEO gaps, or attach an image..."
              value={input}
              onChange={(e) => setInput(e.target.value)}
              disabled={sending}
            />
            <button
              type="submit"
              className="btn btn-primary"
              disabled={sending || (!input.trim() && attachments.length === 0)}
            >
              {sending ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />}
            </button>
          </form>
        </div>
      </div>

      <MediaPickerModal
        isOpen={isMediaOpen}
        onClose={() => setIsMediaOpen(false)}
        onSelect={(url) => {
          setAttachments((prev) => [...prev, { url, name: 'Selected Asset' }]);
          setIsMediaOpen(false);
        }}
      />
    </div>
  );
}
