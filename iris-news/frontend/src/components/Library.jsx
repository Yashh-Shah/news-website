import React, { useState, useEffect } from 'react';
import { Bookmark, BookmarkCheck, ExternalLink, Search, FileText, Trash2, Lock, FolderOpen, X } from 'lucide-react';
import TrustBadge from './TrustBadge';

const timeAgo = (dateStr) => {
  if (!dateStr) return '';
  const s = Math.floor((Date.now() - new Date(dateStr).getTime()) / 1000);
  if (s < 60) return 'just now';
  if (s < 3600) return Math.floor(s / 60) + 'm ago';
  if (s < 86400) return Math.floor(s / 3600) + 'h ago';
  return Math.floor(s / 86400) + 'd ago';
};

export default function Library({ djangoUrl, user, refreshTrigger }) {
  const [activeSubTab, setActiveSubTab] = useState('saved');
  const [savedArticles, setSavedArticles] = useState([]);
  const [briefings, setBriefings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedBriefing, setSelectedBriefing] = useState(null);
  const [search, setSearch] = useState('');
  const [unsaving, setUnsaving] = useState(null);

  // Fetch briefings
  useEffect(() => {
    const fetchBriefings = async () => {
      try {
        const res = await fetch(`${djangoUrl}/generated-articles/`);
        if (res.ok) {
          const data = await res.json();
          setBriefings(Array.isArray(data) ? data : (data.results || []));
        }
      } catch (e) {
        console.error(e);
      }
    };
    fetchBriefings();
  }, [djangoUrl, refreshTrigger]);

  // Fetch saved articles (with localStorage fallback)
  useEffect(() => {
    const fetchSaved = async () => {
      setLoading(true);
      try {
        let list = [];
        if (user?.access) {
          const res = await fetch(`${djangoUrl}/saved/`, {
            headers: { 'Authorization': `Bearer ${user.access}` }
          });
          if (res.ok) {
            const data = await res.json();
            list = Array.isArray(data) ? data : (data.results || []);
          }
        }
        if (list.length === 0) {
          const localSaved = localStorage.getItem('iris_saved_articles');
          if (localSaved) {
            list = JSON.parse(localSaved);
          }
        }
        setSavedArticles(list);
      } catch (e) {
        console.error('[Library] Fetch saved error:', e);
        const localSaved = localStorage.getItem('iris_saved_articles');
        if (localSaved) setSavedArticles(JSON.parse(localSaved));
      } finally {
        setLoading(false);
      }
    };
    fetchSaved();
  }, [djangoUrl, user, refreshTrigger]);

  const handleUnsave = async (articleId) => {
    if (!user?.access) return;
    setUnsaving(articleId);
    try {
      await fetch(`${djangoUrl}/saved/`, {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${user.access}`
        },
        body: JSON.stringify({ article_id: articleId })
      });
      setSavedArticles(prev => prev.filter(s => {
        const id = s.article_details?.id || s.article;
        return id !== articleId;
      }));
    } catch (e) {
      console.error('[Library] Unsave error:', e);
    } finally {
      setUnsaving(null);
    }
  };

  const filteredBriefings = briefings.filter(b =>
    !search || b.headline.toLowerCase().includes(search.toLowerCase()) || b.topic.toLowerCase().includes(search.toLowerCase())
  );

  const filteredSaved = savedArticles.filter(s => {
    if (!search) return true;
    const det = s.article_details || {};
    return (det.title || '').toLowerCase().includes(search.toLowerCase()) ||
           (det.source_name || '').toLowerCase().includes(search.toLowerCase());
  });

  return (
    <div className="fade-in">
      <div className="content-area">
        <div className="main-column">

          {/* Sub-tab navigation */}
          <div className="library-tabs">
            <button
              className={`library-tab ${activeSubTab === 'saved' ? 'active' : ''}`}
              onClick={() => setActiveSubTab('saved')}
            >
              <Bookmark size={14} />
              Saved Articles
              {savedArticles.length > 0 && (
                <span className="library-tab-count">{savedArticles.length}</span>
              )}
            </button>
            <button
              className={`library-tab ${activeSubTab === 'briefings' ? 'active' : ''}`}
              onClick={() => setActiveSubTab('briefings')}
            >
              <FileText size={14} />
              Briefings
              {briefings.length > 0 && (
                <span className="library-tab-count">{briefings.length}</span>
              )}
            </button>
          </div>

          {/* Search bar */}
          <div style={{ marginBottom: 16 }}>
            <div className="search-bar" style={{ maxWidth: 300 }}>
              <Search size={13} style={{ color: 'var(--text-tertiary)' }} />
              <input
                placeholder={activeSubTab === 'saved' ? 'Search saved articles...' : 'Search briefings...'}
                value={search}
                onChange={e => setSearch(e.target.value)}
              />
            </div>
          </div>

          {/* ====== SAVED ARTICLES TAB ====== */}
          {activeSubTab === 'saved' && (
            <>
              {!user ? (
                <div className="empty-state">
                  <div className="empty-icon"><Lock size={32} style={{ color: 'var(--text-tertiary)' }} /></div>
                  <div className="empty-title">Sign in to save articles</div>
                  <div className="empty-desc">
                    Save articles for later reading. Your saves are private — only you can see them.
                  </div>
                </div>
              ) : loading ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  {[1, 2, 3].map(i => (
                    <div key={i} style={{ padding: 16, borderBottom: '1px solid var(--border)' }}>
                      <div className="skeleton skeleton-title" style={{ width: '50%' }} />
                      <div className="skeleton skeleton-text" style={{ width: '90%' }} />
                    </div>
                  ))}
                </div>
              ) : filteredSaved.length === 0 ? (
                <div className="empty-state">
                  <div className="empty-icon"><Bookmark size={32} style={{ color: 'var(--text-tertiary)' }} /></div>
                  <div className="empty-title">{search ? 'No matches found' : 'No saved articles yet'}</div>
                  <div className="empty-desc">
                    {search ? 'Try a different search term.' : 'Use the bookmark icon on any article or in Story Mode to save it here.'}
                  </div>
                </div>
              ) : (
                <div>
                  {filteredSaved.map(saved => {
                    const art = saved.article_details || {};
                    const articleId = art.id || saved.article;
                    return (
                      <div key={saved.id || articleId} className="article-card saved-article-card">
                        <div style={{ display: 'flex', gap: 14 }}>
                          {/* Thumbnail */}
                          {art.image_url ? (
                            <div className="saved-thumb" style={{ backgroundImage: `url(${art.image_url})` }} />
                          ) : (
                            <div className="saved-thumb saved-thumb-empty">
                              <FileText size={18} style={{ color: 'var(--text-muted)' }} />
                            </div>
                          )}

                          {/* Content */}
                          <div style={{ flex: 1, minWidth: 0 }}>
                            <div className="card-meta">
                              <span className="source-name">{art.source_name || 'Unknown source'}</span>
                              {art.source_category && (
                                <>
                                  <span>·</span>
                                  <span>{art.source_category}</span>
                                </>
                              )}
                              <span>·</span>
                              <span>{timeAgo(art.published_date || saved.saved_at)}</span>
                            </div>
                            <div className="card-headline">{art.title || 'Untitled article'}</div>
                            <div className="card-summary">{(art.summary || '').slice(0, 120)}</div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 8 }}>
                              {art.trust_signal && (
                                <TrustBadge signal={art.trust_signal} reason={art.trust_reason} compact />
                              )}
                              {art.url && (
                                <a
                                  href={art.url}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="meta"
                                  style={{ color: 'var(--accent)', textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: 3 }}
                                >
                                  <ExternalLink size={11} /> Read
                                </a>
                              )}
                              <button
                                className="btn-icon"
                                onClick={() => handleUnsave(articleId)}
                                disabled={unsaving === articleId}
                                title="Remove from saved"
                                style={{ color: 'var(--error)', fontSize: '0.7rem', display: 'inline-flex', alignItems: 'center', gap: 3 }}
                              >
                                <Trash2 size={12} /> {unsaving === articleId ? 'Removing…' : 'Remove'}
                              </button>
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          )}

          {/* ====== BRIEFINGS TAB ====== */}
          {activeSubTab === 'briefings' && (
            <>
              {filteredBriefings.length === 0 ? (
                <div className="empty-state">
                  <div className="empty-icon"><FolderOpen size={32} style={{ color: 'var(--text-tertiary)' }} /></div>
                  <div className="empty-title">{search ? 'No matching briefings' : 'No briefings yet'}</div>
                  <div className="empty-desc">Create your first synthesized briefing report in the Briefings tab.</div>
                </div>
              ) : (
                <div>
                  {filteredBriefings.map(b => (
                    <div
                      key={b.id}
                      className="article-card"
                      onClick={() => setSelectedBriefing(b)}
                    >
                      <div className="card-meta">
                        <span style={{ color: 'var(--accent)' }}>{b.topic}</span>
                        <span>·</span>
                        <span>{b.diversity_label || `${b.sources_details?.length || 1} sources`}</span>
                        <span>·</span>
                        <span>{timeAgo(b.created_at)}</span>
                      </div>
                      <div className="card-headline">{b.headline}</div>
                      <div className="card-summary">{b.summary}</div>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </div>

        {/* Side Rail */}
        <div className="side-rail">
          <div className="rail-section">
            <div className="rail-section-title">Library Overview</div>
            <div className="rail-stat">
              <span className="stat-label">Saved Articles</span>
              <span className="stat-value">{savedArticles.length}</span>
            </div>
            <div className="rail-stat">
              <span className="stat-label">Briefings</span>
              <span className="stat-value">{briefings.length}</span>
            </div>
          </div>
          {user && (
            <div className="rail-section">
              <div className="rail-section-title">Your Data</div>
              <p style={{ fontSize: '0.72rem', color: 'var(--text-tertiary)', lineHeight: 1.5 }}>
                Your saved articles and reading history are completely private. No one else can see what you save or read.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Briefing Detail Modal */}
      {selectedBriefing && (
        <div className="modal-overlay" onClick={() => setSelectedBriefing(null)}>
          <div className="modal-content" style={{ maxWidth: 720, maxHeight: '85vh', display: 'flex', flexDirection: 'column' }} onClick={e => e.stopPropagation()}>
            <div style={{ padding: '20px 24px', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <div>
                <div className="meta" style={{ marginBottom: 6 }}>
                  <span style={{ color: 'var(--accent)' }}>{selectedBriefing.topic}</span>
                  <span> · </span>
                  <span>{selectedBriefing.diversity_label}</span>
                </div>
                <h2 className="headline-md">{selectedBriefing.headline}</h2>
              </div>
              <button className="btn-icon" onClick={() => setSelectedBriefing(null)}><X size={16} /></button>
            </div>

            <div style={{ flex: 1, overflowY: 'auto', padding: '20px 24px' }}>
              {selectedBriefing.sources_details?.length > 0 && (
                <div style={{ padding: 12, border: '1px solid var(--border)', borderRadius: 'var(--radius)', marginBottom: 20, background: 'var(--bg-surface)' }}>
                  <div className="meta" style={{ marginBottom: 6 }}>Source Outlets Used</div>
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
                    {selectedBriefing.sources_details.map((src, i) => (
                      <div key={i} style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                        <span className="meta" style={{ fontSize: '0.65rem' }}>{src.source_name}</span>
                        <TrustBadge signal={src.trust_signal} reason={src.trust_reason} compact />
                      </div>
                    ))}
                  </div>
                </div>
              )}
              <div className="markdown-body">
                <p style={{ fontWeight: 600, color: 'var(--text)', marginBottom: 16 }}>{selectedBriefing.summary}</p>
                <div style={{ whiteSpace: 'pre-wrap' }}>{selectedBriefing.content}</div>
              </div>
            </div>

            <div style={{ padding: '14px 24px', borderTop: '1px solid var(--border)', textAlign: 'right' }}>
              <button className="btn btn-ghost" onClick={() => setSelectedBriefing(null)} style={{ fontSize: '0.72rem' }}>Close</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
