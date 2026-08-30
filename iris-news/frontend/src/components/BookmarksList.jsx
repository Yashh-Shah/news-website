import React, { useState, useEffect } from 'react';
import { Star, ExternalLink, Clock, Filter, Loader } from 'lucide-react';

const DJANGO_URL = 'http://127.0.0.1:8000/api';

export default function BookmarksList({ user }) {
  const [bookmarks, setBookmarks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [categoryFilter, setCategoryFilter] = useState('');
  const [removing, setRemoving] = useState({});

  const authHeaders = () => ({
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${user.access || user.token}`
  });

  useEffect(() => { fetchBookmarks(); }, []);

  const fetchBookmarks = async () => {
    setLoading(true);
    try {
      const res = await fetch(`${DJANGO_URL}/bookmarks/`, { headers: authHeaders() });
      setBookmarks(await res.json());
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  };

  const removeBookmark = async (articleId) => {
    setRemoving(prev => ({ ...prev, [articleId]: true }));
    try {
      await fetch(`${DJANGO_URL}/bookmarks/toggle/`, {
        method: 'POST', headers: authHeaders(), body: JSON.stringify({ article_id: articleId })
      });
      setBookmarks(prev => prev.filter(b => b.article.id !== articleId));
    } catch (e) { console.error(e); }
    finally { setRemoving(prev => ({ ...prev, [articleId]: false })); }
  };

  const categories = [...new Set(bookmarks.map(b => b.article.category).filter(Boolean))];
  const filtered = categoryFilter
    ? bookmarks.filter(b => b.article.category === categoryFilter)
    : bookmarks;

  return (
    <div className="fade-in" style={{ maxWidth: 800, margin: '0 auto', padding: '0 16px' }}>

      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
        <h2 style={{ fontFamily: 'Outfit', fontSize: '1.3rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: 8 }}>
          <Star size={22} style={{ color: 'var(--warning)' }} />
          Your Bookmarks
          {!loading && (
            <span style={{ fontSize: '0.8rem', color: 'rgba(255,255,255,0.4)', fontWeight: 400 }}>
              ({filtered.length})
            </span>
          )}
        </h2>

        {categories.length > 0 && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Filter size={14} style={{ color: 'rgba(255,255,255,0.4)' }} />
            <select
              className="select-field"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              style={{ width: 'auto', padding: '6px 12px', fontSize: '0.8rem', minWidth: 140 }}
            >
              <option value="">All Categories</option>
              {categories.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
        )}
      </div>

      {/* Content */}
      {loading ? (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: 16 }}>
          {[1, 2, 3].map(i => (
            <div key={i} className="glass-card">
              <div className="skeleton skeleton-title" />
              <div className="skeleton skeleton-text" />
              <div className="skeleton skeleton-text" style={{ width: '60%' }} />
            </div>
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="glass-panel" style={{ padding: 60, textAlign: 'center' }}>
          <Star size={48} style={{ color: 'var(--warning)', marginBottom: 16, opacity: 0.4 }} />
          <h3 style={{ fontFamily: 'Outfit', fontSize: '1.1rem', color: 'rgba(255,255,255,0.6)', marginBottom: 8 }}>
            {categoryFilter ? `No bookmarks in "${categoryFilter}"` : 'No bookmarks yet'}
          </h3>
          <p style={{ color: 'rgba(255,255,255,0.35)', fontSize: '0.85rem' }}>
            Star articles from the news feed to save them here for later.
          </p>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: 16 }}>
          {filtered.map(b => (
            <div key={b.id} className="glass-card" style={{ display: 'flex', flexDirection: 'column' }}>
              {/* Article info */}
              <div style={{ flex: 1 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8 }}>
                  {b.article.category && (
                    <span style={{
                      background: 'rgba(139,92,246,0.15)', color: 'var(--primary)',
                      fontSize: '0.65rem', padding: '2px 8px', borderRadius: 6, fontWeight: 600,
                      textTransform: 'uppercase', letterSpacing: 0.5
                    }}>
                      {b.article.category}
                    </span>
                  )}
                  <button
                    onClick={() => removeBookmark(b.article.id)}
                    disabled={removing[b.article.id]}
                    title="Remove bookmark"
                    style={{
                      background: 'none', border: 'none', cursor: 'pointer',
                      color: 'var(--warning)', padding: 2, transition: 'all 0.2s'
                    }}
                  >
                    {removing[b.article.id] ? <Loader size={16} className="spin-slow" /> : <Star size={16} fill="currentColor" />}
                  </button>
                </div>

                <h3 style={{
                  fontFamily: 'Outfit', fontSize: '0.95rem', fontWeight: 700,
                  lineHeight: 1.3, marginBottom: 8,
                  display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden'
                }}>
                  {b.article.title}
                </h3>

                {b.article.summary && (
                  <p style={{
                    fontSize: '0.8rem', color: 'rgba(255,255,255,0.5)', lineHeight: 1.5,
                    display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical', overflow: 'hidden',
                    marginBottom: 12
                  }}>
                    {b.article.summary}
                  </p>
                )}
              </div>

              {/* Footer */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: 12, borderTop: '1px solid rgba(255,255,255,0.05)' }}>
                <div style={{ fontSize: '0.7rem', color: 'rgba(255,255,255,0.35)' }}>
                  {b.article.source_name && <span>{b.article.source_name} · </span>}
                  <Clock size={10} style={{ verticalAlign: 'middle', marginRight: 2 }} />
                  {new Date(b.article.published_date).toLocaleDateString()}
                </div>
                <button
                  onClick={() => window.open(b.article.url, '_blank')}
                  style={{
                    background: 'rgba(6,182,212,0.1)', border: '1px solid rgba(6,182,212,0.2)',
                    color: 'var(--secondary)', borderRadius: 6, padding: '4px 10px', cursor: 'pointer',
                    fontSize: '0.7rem', display: 'flex', alignItems: 'center', gap: 4
                  }}
                >
                  <ExternalLink size={10} /> Read
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
