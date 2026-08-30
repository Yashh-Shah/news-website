import React, { useState, useEffect } from 'react';
import { Inbox, Send, X, Clock, ExternalLink, Check, Users, MessageCircle, Loader, Paperclip } from 'lucide-react';

const DJANGO_URL = 'http://127.0.0.1:8000/api';

const AVATAR_COLORS = ['#4f7df9','#34a853','#f5a623','#e34850','#8b5cf6','#06b6d4'];
const getColor = (n) => AVATAR_COLORS[(n||'U').charCodeAt(0) % AVATAR_COLORS.length];

const timeAgo = (dateStr) => {
  const s = Math.floor((Date.now() - new Date(dateStr).getTime()) / 1000);
  if (s < 60) return 'just now';
  if (s < 3600) return Math.floor(s / 60) + 'm ago';
  if (s < 86400) return Math.floor(s / 3600) + 'h ago';
  return Math.floor(s / 86400) + 'd ago';
};

export default function DirectShare({ user }) {
  const [shares, setShares] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [showShareModal, setShowShareModal] = useState(false);

  // Share modal state
  const [step, setStep] = useState(1);
  const [friends, setFriends] = useState([]);
  const [articles, setArticles] = useState([]);
  const [selectedFriend, setSelectedFriend] = useState(null);
  const [selectedArticle, setSelectedArticle] = useState(null);
  const [shareMessage, setShareMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [sendSuccess, setSendSuccess] = useState(false);
  const [articleSearch, setArticleSearch] = useState('');

  const authHeaders = () => ({
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${user.access || user.token}`
  });

  useEffect(() => { fetchInbox(); }, []);

  const fetchInbox = async () => {
    setLoading(true);
    try {
      const res = await fetch(`${DJANGO_URL}/shares/inbox/`, { headers: authHeaders() });
      const data = await res.json();
      setShares(data.shares || []);
      setUnreadCount(data.unread_count || 0);
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  };

  const markAsRead = async (shareId) => {
    try {
      await fetch(`${DJANGO_URL}/shares/${shareId}/read/`, { method: 'POST', headers: authHeaders() });
      setShares(prev => prev.map(s => s.id === shareId ? { ...s, is_read: true } : s));
      setUnreadCount(prev => Math.max(0, prev - 1));
    } catch (e) { console.error(e); }
  };

  const openShareModal = async () => {
    setShowShareModal(true);
    setStep(1);
    setSelectedFriend(null);
    setSelectedArticle(null);
    setShareMessage('');
    setSendSuccess(false);
    try {
      const [fRes, aRes] = await Promise.all([
        fetch(`${DJANGO_URL}/friends/`, { headers: authHeaders() }),
        fetch(`${DJANGO_URL}/articles/?page_size=30`, { headers: authHeaders() })
      ]);
      setFriends(await fRes.json());
      const aData = await aRes.json();
      setArticles(aData.results || aData || []);
    } catch (e) { console.error(e); }
  };

  const handleSend = async () => {
    if (!selectedFriend || !selectedArticle) return;
    setSending(true);
    try {
      const res = await fetch(`${DJANGO_URL}/shares/send/`, {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({
          receiver_id: selectedFriend.user_id,
          article_id: selectedArticle.id,
          message: shareMessage.trim()
        })
      });
      if (res.ok) {
        setSendSuccess(true);
        setTimeout(() => { setShowShareModal(false); setSendSuccess(false); }, 1500);
      }
    } catch (e) { console.error(e); }
    finally { setSending(false); }
  };

  return (
    <div className="fade-in" style={{ maxWidth: 680, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <h2 style={{ fontSize: 16, fontWeight: 700 }}>Shared Inbox</h2>
          {unreadCount > 0 && (
            <span style={{ background: 'var(--accent)', color: 'white', fontSize: 11, padding: '2px 8px', borderRadius: 10, fontWeight: 700 }}>
              {unreadCount} new
            </span>
          )}
        </div>
        <button className="btn btn-primary" onClick={openShareModal} style={{ fontSize: 12, padding: '6px 14px' }}>
          <Send size={12} /> Share Article
        </button>
      </div>

      {/* Inbox List */}
      {loading ? (
        <div className="surface" style={{ overflow: 'hidden' }}>
          {[1, 2].map(i => (
            <div key={i} className="inbox-item">
              <div className="skeleton-avatar" />
              <div style={{ flex: 1 }}>
                <div className="skeleton-title" style={{ width: '30%' }} />
                <div className="skeleton-line" style={{ width: '70%' }} />
              </div>
            </div>
          ))}
        </div>
      ) : shares.length === 0 ? (
        <div className="empty-state">
          <Inbox size={36} className="empty-state-icon" />
          <h3>Shared inbox is empty</h3>
          <p>When connections share stories with you, they'll appear here.</p>
        </div>
      ) : (
        <div className="surface" style={{ overflow: 'hidden' }}>
          {shares.map(s => (
            <div key={s.id} className={`inbox-item ${!s.is_read ? 'unread' : ''}`}>
              <div className="avatar-sm avatar" style={{ background: getColor(s.sender) }}>
                {s.sender_initial}
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                  <span style={{ fontWeight: 600, fontSize: 13 }}>{s.sender}</span>
                  <span style={{ color: 'var(--text-tertiary)', fontSize: 11 }}>{timeAgo(s.created_at)}</span>
                  {!s.is_read && (
                    <span style={{ background: 'var(--accent)', width: 6, height: 6, borderRadius: '50%' }} />
                  )}
                </div>

                {s.message && (
                  <p style={{ fontSize: 13, color: 'var(--text-secondary)', marginBottom: 8, fontStyle: 'italic' }}>
                    "{s.message}"
                  </p>
                )}

                <div 
                  className="article-embed" 
                  onClick={() => window.open(s.article.url, '_blank')}
                >
                  <div className="article-embed-body">
                    <div className="article-embed-title" style={{ fontSize: 13 }}>{s.article.title}</div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 4 }}>
                      <ExternalLink size={10} style={{ color: 'var(--accent)' }} />
                      <span className="article-embed-source">Open article</span>
                    </div>
                  </div>
                </div>

                {!s.is_read && (
                  <button
                    onClick={(e) => { e.stopPropagation(); markAsRead(s.id); }}
                    className="btn btn-secondary"
                    style={{ marginTop: 8, padding: '4px 8px', fontSize: 11 }}
                  >
                    Mark as Read
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Share Modal */}
      {showShareModal && (
        <div className="modal-overlay">
          <div className="modal-panel" style={{ maxWidth: 440 }}>
            <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ fontSize: 15, fontWeight: 700 }}>Share Article</h3>
              <button onClick={() => setShowShareModal(false)} className="btn-icon" style={{ padding: 4 }}>
                <X size={16} />
              </button>
            </div>

            {/* Step bars */}
            <div style={{ display: 'flex', padding: '12px 20px', gap: 6 }}>
              {[1, 2, 3].map(s => (
                <div key={s} style={{ flex: 1, height: 2, background: step >= s ? 'var(--accent)' : 'var(--border)' }} />
              ))}
            </div>

            <div style={{ padding: 20, overflowY: 'auto' }}>
              {sendSuccess ? (
                <div style={{ textAlign: 'center', padding: 20 }}>
                  <div style={{ width: 44, height: 44, borderRadius: '50%', background: 'var(--success-muted)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 12px' }}>
                    <Check size={20} style={{ color: 'var(--success)' }} />
                  </div>
                  <h4 style={{ fontWeight: 600, color: 'var(--success)' }}>Story Shared</h4>
                  <p style={{ color: 'var(--text-secondary)', fontSize: 13, marginTop: 4 }}>Shared with {selectedFriend?.username}</p>
                </div>
              ) : step === 1 ? (
                <div>
                  <label className="section-label" style={{ display: 'block', marginBottom: 10 }}>Select Connection</label>
                  {friends.length === 0 ? (
                    <p style={{ color: 'var(--text-tertiary)', fontSize: 13, textAlign: 'center', padding: 10 }}>
                      No active connections. Add some connections first.
                    </p>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                      {friends.map(f => (
                        <div
                          key={f.user_id}
                          onClick={() => { setSelectedFriend(f); setStep(2); }}
                          className="friend-card"
                          style={{ cursor: 'pointer' }}
                        >
                          <div className="avatar-sm avatar" style={{ background: getColor(f.username) }}>
                            {f.initial}
                          </div>
                          <span style={{ fontWeight: 600, fontSize: 13 }}>{f.username}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ) : step === 2 ? (
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                    <button onClick={() => setStep(1)} className="btn btn-ghost" style={{ padding: 0, fontSize: 12 }}>← Back</button>
                    <label className="section-label" style={{ margin: 0 }}>Select Story</label>
                  </div>
                  <input
                    className="input-field"
                    placeholder="Search articles..."
                    value={articleSearch}
                    onChange={e => setArticleSearch(e.target.value)}
                    style={{ marginBottom: 10, fontSize: 12, padding: '7px 10px' }}
                  />
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 4, maxHeight: 200, overflowY: 'auto' }}>
                    {articles
                      .filter(a => a.title.toLowerCase().includes(articleSearch.toLowerCase()))
                      .slice(0, 10)
                      .map(a => (
                        <div
                          key={a.id}
                          onClick={() => { setSelectedArticle(a); setStep(3); }}
                          className="surface-flat"
                          style={{ padding: 10, cursor: 'pointer', fontSize: 12 }}
                        >
                          <div style={{ fontWeight: 600, marginBottom: 2 }}>{a.title}</div>
                          <div style={{ color: 'var(--text-tertiary)', fontSize: 11 }}>{a.source_name}</div>
                        </div>
                      ))}
                  </div>
                </div>
              ) : (
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
                    <button onClick={() => setStep(2)} className="btn btn-ghost" style={{ padding: 0, fontSize: 12 }}>← Back</button>
                    <label className="section-label" style={{ margin: 0 }}>Confirm Share</label>
                  </div>

                  <div className="surface-flat" style={{ padding: 12, marginBottom: 12, fontSize: 13 }}>
                    <div style={{ marginBottom: 6 }}>
                      <span style={{ color: 'var(--text-tertiary)' }}>Sharing with: </span>
                      <strong>{selectedFriend?.username}</strong>
                    </div>
                    <div>
                      <span style={{ color: 'var(--text-tertiary)' }}>Article: </span>
                      <strong>{selectedArticle?.title}</strong>
                    </div>
                  </div>

                  <textarea
                    className="input-field"
                    placeholder="Add a comment... (optional)"
                    value={shareMessage}
                    onChange={e => setShareMessage(e.target.value.slice(0, 200))}
                    rows={3}
                    style={{ resize: 'none', marginBottom: 12, fontSize: 13 }}
                  />

                  <button
                    className="btn btn-primary"
                    onClick={handleSend}
                    disabled={sending}
                    style={{ width: '100%', justifyContent: 'center' }}
                  >
                    Share
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
