import React, { useState, useEffect, useRef } from 'react';
import { Search, ExternalLink, X, ChevronRight, Zap, Globe, ShieldCheck } from 'lucide-react';
import TrustBadge from './TrustBadge';
import ArticleDetailModal from './ArticleDetailModal';
import { cleanText } from '../utils/cleanText';

const timeAgo = (dateStr) => {
  if (!dateStr) return '';
  const s = Math.floor((Date.now() - new Date(dateStr).getTime()) / 1000);
  if (s < 60) return 'just now';
  if (s < 3600) return Math.floor(s / 60) + 'm ago';
  if (s < 86400) return Math.floor(s / 3600) + 'h ago';
  if (s < 604800) return Math.floor(s / 86400) + 'd ago';
  return new Date(dateStr).toLocaleDateString();
};

const formatDate = (dateStr) => {
  if (!dateStr) return '';
  return new Date(dateStr).toLocaleDateString('en-US', {
    weekday: 'long', month: 'long', day: 'numeric', year: 'numeric'
  });
};

const FALLBACK_IMAGE_MAP = {
  cricket: 'https://images.unsplash.com/photo-1531415074968-036ba1b575da?w=800&auto=format&fit=crop',
  sports: 'https://images.unsplash.com/photo-1461896836934-ffe607ba8211?w=800&auto=format&fit=crop',
  technology: 'https://images.unsplash.com/photo-1518770660439-4636190af475?w=800&auto=format&fit=crop',
  tech: 'https://images.unsplash.com/photo-1518770660439-4636190af475?w=800&auto=format&fit=crop',
  finance: 'https://images.unsplash.com/photo-1590283603385-17ffb3a7f29f?w=800&auto=format&fit=crop',
  business: 'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?w=800&auto=format&fit=crop',
  india: 'https://images.unsplash.com/photo-1524492412937-b28074a5d7da?w=800&auto=format&fit=crop',
  politics: 'https://images.unsplash.com/photo-1540910419892-4a36d2c3266c?w=800&auto=format&fit=crop',
};

const getArticleImage = (art) => {
  if (art?.image_url && art.image_url.startsWith('http')) return art.image_url;
  const catKey = (art?.source_category || art?.category || '').toLowerCase();
  for (const [key, url] of Object.entries(FALLBACK_IMAGE_MAP)) {
    if (catKey.includes(key)) return url;
  }
  return 'https://images.unsplash.com/photo-1504711434969-e33886168f5c?w=800&auto=format&fit=crop';
};

export default function ArticleFeeds({ djangoUrl, selectedArticleIds, onSelectionChange, refreshTrigger, user, onNavigate }) {
  const [articles, setArticles] = useState([]);
  const [loading, setLoading] = useState(false);
  const [category, setCategory] = useState('All');
  const [languageFilter, setLanguageFilter] = useState('All');
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [ordering, setOrdering] = useState('relevance');
  const [activeArticle, setActiveArticle] = useState(null);
  const [categories, setCategories] = useState(['All']);

  // 300ms Search Debounce Timer
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search);
    }, 300);
    return () => clearTimeout(timer);
  }, [search]);

  const fetchArticles = async () => {
    setLoading(true);
    try {
      let params = [];
      if (category !== 'All') params.push(`category=${category}`);
      if (languageFilter !== 'All') params.push(`language=${languageFilter}`);
      if (debouncedSearch) params.push(`search=${encodeURIComponent(debouncedSearch)}`);
      if (ordering) params.push(`ordering=${ordering}`);
      const url = `${djangoUrl}/articles/${params.length ? '?' + params.join('&') : ''}`;
      const res = await fetch(url);
      if (!res.ok) throw new Error();
      const data = await res.json();
      const list = data.results || data || [];
      setArticles(list);
      // Extract unique categories
      const cats = ['All', ...new Set(list.map(a => a.source_category).filter(Boolean))];
      setCategories(cats);
    } catch { /* handled */ } finally { setLoading(false); }
  };

  useEffect(() => { fetchArticles(); }, [djangoUrl, category, languageFilter, debouncedSearch, ordering, refreshTrigger]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setDebouncedSearch(search);
    fetchArticles();
  };

  const toggleSelection = (id) => {
    if (selectedArticleIds.includes(id)) {
      onSelectionChange(selectedArticleIds.filter(x => x !== id));
    } else {
      onSelectionChange([...selectedArticleIds, id]);
    }
  };

  return (
    <div className="fade-in">
      <div className="content-area">

        {/* ====== MAIN COLUMN ====== */}
        <div className="main-column">

          {/* Section Header */}
          <div className="section-header">
            <span className="section-title">The Wire</span>
            <span className="section-link">
              {articles.length} dispatches
            </span>
          </div>

          {/* Filter Bar */}
          <div className="filter-bar" style={{ display: 'flex', flexDirection: 'column', gap: 8, alignItems: 'stretch' }}>

            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
              <span className="meta" style={{ fontSize: '0.65rem', color: 'var(--accent)' }}>DISPATCH LANGUAGE:</span>
              <select
                className="select-field"
                value={languageFilter}
                onChange={e => setLanguageFilter(e.target.value)}
                style={{ padding: '6px 10px', fontSize: '0.78rem', minWidth: 210, fontFamily: 'var(--font-mono)' }}
              >
                <option value="All">All Languages</option>
                <option value="English">EN — English</option>
                <optgroup label="India Regional Languages">
                  <option value="Hindi">HI — Hindi (हिंदी)</option>
                  <option value="Tamil">TA — Tamil (தமிழ்)</option>
                  <option value="Telugu">TE — Telugu (తెలుగు)</option>
                  <option value="Malayalam">ML — Malayalam (മലയാളം)</option>
                  <option value="Kannada">KN — Kannada (ಕನ್ನಡ)</option>
                  <option value="Bengali">BN — Bengali (বাংলা)</option>
                  <option value="Marathi">MR — Marathi (मराठी)</option>
                  <option value="Gujarati">GU — Gujarati (ગુજરાતી)</option>
                </optgroup>
                <optgroup label="International Languages">
                  <option value="French">FR — French (Français)</option>
                  <option value="Japanese">JA — Japanese (日本語)</option>
                  <option value="German">DE — German (Deutsch)</option>
                  <option value="Spanish">ES — Spanish (Español)</option>
                  <option value="Arabic">AR — Arabic (العربية)</option>
                </optgroup>
              </select>
              
              <div style={{ marginLeft: 'auto', display: 'flex', gap: 8, alignItems: 'center' }}>
                {/* Search Bar with Explicit Clickable Submit Button */}
                <form onSubmit={handleSearchSubmit} className="search-bar" style={{ maxWidth: 210, position: 'relative' }}>
                  <input
                    placeholder="Filter stories..."
                    value={search}
                    onChange={e => setSearch(e.target.value)}
                    style={{ paddingRight: 28 }}
                  />
                  <button
                    type="submit"
                    title="Click to search"
                    style={{
                      position: 'absolute', right: 4, top: '50%', transform: 'translateY(-50%)',
                      background: 'none', border: 'none', color: '#3b82f6', cursor: 'pointer',
                      display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 4
                    }}
                  >
                    <Search size={14} style={{ color: '#3b82f6' }} />
                  </button>
                </form>

                <select
                  className="select-field"
                  value={ordering}
                  onChange={e => setOrdering(e.target.value)}
                  style={{ padding: '6px 10px', fontSize: '0.78rem' }}
                >
                  <option value="relevance">By Relevance</option>
                  <option value="recency">By Recency</option>
                </select>
              </div>
            </div>
          </div>

          {/* Loading */}
          {loading ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginTop: 16 }}>
              {[1,2,3,4,5].map(i => (
                <div key={i} style={{ paddingBottom: 16, borderBottom: '1px solid var(--border)' }}>
                  <div className="skeleton skeleton-text" style={{ width: '30%' }} />
                  <div className="skeleton skeleton-title" style={{ width: '80%' }} />
                  <div className="skeleton skeleton-text" style={{ width: '100%' }} />
                  <div className="skeleton skeleton-text" style={{ width: '60%' }} />
                </div>
              ))}
            </div>
          ) : articles.length === 0 ? (
            <div className="empty-state">
              <div className="empty-icon"><Globe size={32} style={{ color: 'var(--text-tertiary)' }} /></div>
              <div className="empty-title">No dispatches found</div>
              <div className="empty-desc">
                {search ? `No results for "${search}". Try a different query.` : 'Add feed sources and sync to start receiving articles.'}
              </div>
            </div>
          ) : (
            <>
              {/* Wire Feed */}
              {articles.map((art, i) => (
                <div
                  key={art.id}
                  className={`article-card ${i === 0 ? 'featured' : ''}`}
                  onClick={() => setActiveArticle(art)}
                >
                  <div className="card-meta" style={{ flexWrap: 'wrap', gap: 6 }}>
                    <span className="source-name">{art.source_name || 'Unknown'}</span>
                    <span>·</span>
                    <span>{art.source_category || 'General'}</span>
                    <span>·</span>
                    <span>{timeAgo(art.published_date)}</span>
                    <span>·</span>
                    <span>{art.reading_time_minutes || 2} min read</span>
                    <span>·</span>
                    <TrustBadge signal={art.trust_signal} reason={art.trust_reason} compact />
                    
                    {/* Multilingual Indicator Badge */}
                    {art.detected_language && art.detected_language !== 'English' && (
                      <span className="badge badge-accent" style={{ fontSize: '0.6rem', padding: '1px 6px', display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                        <Globe size={10} /> Translated from {art.detected_language}
                      </span>
                    )}

                    {/* Headline Sentiment Badge */}
                    {art.headline_sentiment && art.headline_sentiment !== 'Neutral' && (
                      <span className="badge" style={{
                        fontSize: '0.6rem', padding: '1px 6px',
                        background: art.headline_sentiment === 'Breaking' ? 'var(--error)' :
                                    art.headline_sentiment === 'Critical' ? 'rgba(224, 74, 74, 0.2)' : 'rgba(46, 160, 80, 0.2)',
                        color: art.headline_sentiment === 'Breaking' ? '#fff' :
                               art.headline_sentiment === 'Critical' ? 'var(--error)' : 'var(--success)'
                      }}>
                        {art.headline_sentiment.toUpperCase()}
                      </span>
                    )}
                  </div>
                  <div style={{ display: 'flex', gap: 16, alignItems: 'flex-start', margin: '8px 0' }}>
                    <div style={{ flex: 1 }}>
                      <div className="card-headline">{cleanText(art.title)}</div>
                      {art.summary && (
                        <div className="card-summary">{cleanText(art.summary)}</div>
                      )}
                    </div>
                    <img
                      src={getArticleImage(art)}
                      alt={art.title}
                      style={{ width: 120, height: 80, objectFit: 'cover', borderRadius: 'var(--radius)', border: '1px solid var(--border)', flexShrink: 0 }}
                    />
                  </div>
                  <div className="card-actions">
                    <label
                      style={{ display: 'flex', alignItems: 'center', gap: 6, cursor: 'pointer' }}
                      onClick={e => e.stopPropagation()}
                    >
                      <input
                        type="checkbox"
                        className="checkbox-wire"
                        checked={selectedArticleIds.includes(art.id)}
                        onChange={() => toggleSelection(art.id)}
                      />
                      <span className="meta" style={{ fontSize: '0.62rem' }}>Select for briefing</span>
                    </label>
                    <a
                      href={art.url}
                      target="_blank"
                      rel="noreferrer"
                      className="meta"
                      style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 4, color: 'var(--text-muted)' }}
                      onClick={e => e.stopPropagation()}
                    >
                      Source <ExternalLink size={10} />
                    </a>
                  </div>
                </div>
              ))}
            </>
          )}

          {/* Briefing Selection Bar */}
          {selectedArticleIds.length > 0 && (
            <div style={{
              position: 'sticky', bottom: 16,
              padding: '12px 20px',
              display: 'flex', justifyContent: 'space-between', alignItems: 'center',
              background: 'var(--bg-surface)', border: '1px solid var(--border)',
              borderRadius: 'var(--radius)', zIndex: 50, marginTop: 16
            }}>
              <span className="meta" style={{ fontSize: '0.72rem', color: 'var(--text)' }}>
                {selectedArticleIds.length} article{selectedArticleIds.length > 1 ? 's' : ''} queued for briefing
              </span>
              <div style={{ display: 'flex', gap: 8 }}>
                <button className="btn btn-ghost" onClick={() => onSelectionChange([])} style={{ fontSize: '0.72rem' }}>Clear</button>
                <button className="btn btn-primary" onClick={() => onNavigate && onNavigate('briefing')} style={{ fontSize: '0.72rem' }}>
                  <Zap size={12} /> Generate Briefing
                </button>
              </div>
            </div>
          )}
        </div>

        {/* ====== SIDE RAIL ====== */}
        <div className="side-rail">
          <div className="rail-section">
            <div className="rail-section-title">Categories</div>
            {categories.map(cat => (
              <button
                key={cat}
                className={`rail-link ${category === cat ? 'active' : ''}`}
                onClick={() => setCategory(cat)}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="rail-section">
            <div className="rail-section-title">Sort By</div>
            <button
              className={`rail-link ${ordering === 'relevance' ? 'active' : ''}`}
              onClick={() => setOrdering('relevance')}
            >
              By Relevance Score
            </button>
            <button
              className={`rail-link ${ordering === 'recency' ? 'active' : ''}`}
              onClick={() => setOrdering('recency')}
            >
              By Recency Date
            </button>
          </div>
        </div>
      </div>

      {/* ====== ARTICLE DETAIL MODAL ====== */}
      {activeArticle && (
        <ArticleDetailModal
          article={activeArticle}
          onClose={() => setActiveArticle(null)}
        />
      )}
    </div>
  );
}
