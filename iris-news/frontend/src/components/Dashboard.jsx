import React, { useState, useEffect } from 'react';
import { ArrowRight, Globe, MapPin, Activity, Zap, BookOpen, Layers } from 'lucide-react';
import TrustBadge from './TrustBadge';
import ArticleDetailModal from './ArticleDetailModal';
import { cleanText } from '../utils/cleanText';

const timeAgo = (dateStr) => {
  if (!dateStr) return '';
  const s = Math.floor((Date.now() - new Date(dateStr).getTime()) / 1000);
  if (s < 60) return 'just now';
  if (s < 3600) return Math.floor(s / 60) + 'm ago';
  if (s < 86400) return Math.floor(s / 3600) + 'h ago';
  return Math.floor(s / 86400) + 'd ago';
};

export default function Dashboard({ djangoUrl, nodeUrl, refreshTrigger, onSyncTriggered, user, onNavigate }) {
  const [articles, setArticles] = useState([]);
  const [localArticles, setLocalArticles] = useState([]);
  const [briefings, setBriefings] = useState([]);
  const [sources, setSources] = useState([]);
  const [ads, setAds] = useState([]);
  const [followedTopics, setFollowedTopics] = useState([]);
  const [loading, setLoading] = useState(true);
  const [ingestionLogs, setIngestionLogs] = useState('System ready. Background cron scheduler active.');
  const [selectedArticle, setSelectedArticle] = useState(null);

  useEffect(() => {
    let isMounted = true;
    const fetchData = async () => {
      setLoading(true);
      try {
        const [artRes, locRes, briefRes, srcRes, adRes] = await Promise.all([
          fetch(`${djangoUrl}/articles/?ordering=relevance`),
          fetch(`${djangoUrl}/articles/?region=local`),
          fetch(`${djangoUrl}/generated-articles/`),
          fetch(`${djangoUrl}/sources/`),
          fetch(`${djangoUrl}/ads/`)
        ]);

        if (isMounted) {
          if (artRes.ok) {
            const data = await artRes.json();
            setArticles(Array.isArray(data) ? data : (data.results || []));
          }
          if (locRes.ok) {
            const data = await locRes.json();
            setLocalArticles(Array.isArray(data) ? data : (data.results || []));
          }
          if (briefRes.ok) {
            const data = await briefRes.json();
            setBriefings(Array.isArray(data) ? data : (data.results || []));
          }
          if (srcRes.ok) {
            const data = await srcRes.json();
            setSources(Array.isArray(data) ? data : (data.results || []));
          }
          if (adRes.ok) {
            const data = await adRes.json();
            setAds(Array.isArray(data) ? data : (data.results || []));
          }
        }

        // Fetch followed topics if logged in
        if (user?.access) {
          const topicRes = await fetch(`${djangoUrl}/topics/follow/`, {
            headers: { 'Authorization': `Bearer ${user.access}` }
          });
          if (topicRes.ok && isMounted) {
            setFollowedTopics(await topicRes.json());
          }
        }
      } catch (err) {
        console.error('Error fetching dashboard data:', err);
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    fetchData();
    return () => { isMounted = false; };
  }, [djangoUrl, refreshTrigger, user]);

  const allArticles = Array.isArray(articles) ? articles : [];
  const topStory = allArticles[0];

  // Category-based topic rails
  const categories = [...new Set(allArticles.map(a => a.source_category).filter(Boolean))];
  const articlesByCategory = {};
  categories.forEach(cat => {
    articlesByCategory[cat] = allArticles.filter(a => a.source_category === cat).slice(0, 6);
  });

  // Source diversity
  const categoryCount = {};
  allArticles.forEach(a => {
    const cat = a.source_category || 'General';
    categoryCount[cat] = (categoryCount[cat] || 0) + 1;
  });
  const totalArticles = allArticles.length;

  return (
    <div className="fade-in">

      {/* ====== HERO SECTION ====== */}
      {!loading && topStory && (
        <div className="hero-section" onClick={() => onNavigate && onNavigate('discover')}>
          <div
            className="hero-bg"
            style={{
              backgroundImage: topStory.image_url ? `url(${topStory.image_url})` : 'none',
              backgroundColor: topStory.image_url ? 'transparent' : 'var(--bg-elevated)',
            }}
          />
          <div className="hero-gradient" />
          <div className="hero-content">
            <div className="hero-meta">
              <span className="hero-source">{topStory.source_name}</span>
              {topStory.source_category && (
                <>
                  <span className="hero-dot">·</span>
                  <span>{topStory.source_category}</span>
                </>
              )}
              <span className="hero-dot">·</span>
              <span>{timeAgo(topStory.published_date)}</span>
              <span className="hero-dot">·</span>
              <TrustBadge signal={topStory.trust_signal} reason={topStory.trust_reason} compact />
            </div>
            <h1 className="hero-headline" onClick={() => setSelectedArticle(topStory)} style={{ cursor: 'pointer' }}>
              {cleanText(topStory.title)}
            </h1>
            <p className="hero-summary">
              {cleanText(topStory.summary).slice(0, 200)}
              {cleanText(topStory.summary).length > 200 ? '…' : ''}
            </p>
            <div className="hero-actions">
              <span className="meta" style={{ color: 'rgba(255,255,255,0.5)' }}>
                {topStory.reading_time_minutes || '~2'} min read
              </span>
              {topStory.url && (
                <a
                  href={topStory.url}
                  target="_blank"
                  rel="noreferrer"
                  className="hero-read-link"
                  onClick={e => e.stopPropagation()}
                >
                  Read Full Story →
                </a>
              )}
            </div>
          </div>
        </div>
      )}

      <div className="content-area">
        {/* ====== MAIN COLUMN ====== */}
        <div className="main-column">

          <div className="section-header">
            <span className="section-title">Front Page</span>
            <span className="section-link" onClick={() => onNavigate && onNavigate('discover')}>
              View Full Wire <ArrowRight size={11} style={{ verticalAlign: 'middle' }} />
            </span>
          </div>

          {loading ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div className="skeleton skeleton-card" style={{ height: 200 }} />
              <div className="skeleton skeleton-title" style={{ width: '60%' }} />
              <div className="skeleton skeleton-text" style={{ width: '90%' }} />
            </div>
          ) : allArticles.length === 0 ? (
            <div className="empty-state">
              <div className="empty-icon"><Globe size={32} style={{ color: 'var(--text-tertiary)' }} /></div>
              <div className="empty-title">No stories on the wire</div>
              <div className="empty-desc">Head to Sources to trigger an ingestion sync.</div>
            </div>
          ) : (
            <>
              {/* ===== TOPIC SECTION RAILS ===== */}
              {categories.map(cat => (
                <div key={cat} className="topic-rail-section">
                  <div className="section-header">
                    <span className="section-title">{cat}</span>
                    <span className="section-link" onClick={() => onNavigate && onNavigate('discover')}>
                      View All <ArrowRight size={11} style={{ verticalAlign: 'middle' }} />
                    </span>
                  </div>
                  <div className="topic-rail-scroll">
                    {articlesByCategory[cat].map(art => (
                      <a
                        key={art.id}
                        href={art.url}
                        target="_blank"
                        rel="noreferrer"
                        className="topic-rail-card"
                      >
                        {art.image_url ? (
                          <div
                            className="topic-rail-card-img"
                            style={{ backgroundImage: `url(${art.image_url})` }}
                          />
                        ) : (
                          <div className="topic-rail-card-img topic-rail-card-img-empty">
                            <Globe size={18} style={{ color: 'var(--text-muted)' }} />
                          </div>
                        )}
                        <div className="topic-rail-card-body">
                          <div className="meta" style={{ marginBottom: 4 }}>
                            {art.source_name}
                          </div>
                          <div className="card-headline" style={{ fontSize: '0.78rem', lineHeight: 1.3 }}>
                            {cleanText(art.title)}
                          </div>
                          <div className="meta" style={{ marginTop: 6 }}>
                            {timeAgo(art.published_date)}
                          </div>
                        </div>
                      </a>
                    ))}
                  </div>
                </div>
              ))}

              {/* ===== TODAY'S WIRE (fallback flat list of remaining articles) ===== */}
              {allArticles.slice(1, 6).length > 0 && (
                <div style={{ marginTop: 24 }}>
                  <div className="section-header">
                    <span className="section-title">Today's Wire</span>
                    <span className="section-link">{allArticles.length} updates</span>
                  </div>
                  {allArticles.slice(1, 6).map(art => (
                    <div key={art.id} className="article-card" onClick={() => onNavigate && onNavigate('discover')}>
                      <div className="card-meta">
                        <span className="source-name">{art.source_name}</span>
                        <span>·</span>
                        <span>{timeAgo(art.published_date)}</span>
                        <span>·</span>
                        <TrustBadge signal={art.trust_signal} reason={art.trust_reason} compact />
                      </div>
                      <div className="card-headline">{cleanText(art.title)}</div>
                      <div className="card-summary">{cleanText(art.summary)}</div>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </div>

        {/* ====== SIDE RAIL ====== */}
        <div className="side-rail">

          {/* Near You */}
          <div className="rail-section">
            <div className="rail-section-title" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span>Near You</span>
              <span className="meta" style={{ textTransform: 'none', color: 'var(--accent)' }}>
                <MapPin size={10} style={{ verticalAlign: 'middle' }} /> Local
              </span>
            </div>
            {localArticles.length > 0 ? (
              localArticles.slice(0, 3).map(art => (
                <a key={art.id} href={art.url} target="_blank" rel="noreferrer" style={{ textDecoration: 'none', color: 'inherit' }}>
                  <div style={{ padding: '8px 0', borderBottom: '1px solid var(--border)' }}>
                    <div className="meta" style={{ marginBottom: 2 }}>{art.source_name}</div>
                    <div style={{ fontSize: '0.82rem', color: 'var(--text)' }}>{art.title}</div>
                  </div>
                </a>
              ))
            ) : (
              <p style={{ fontSize: '0.78rem', color: 'var(--text-tertiary)', padding: '6px 0' }}>
                No local dispatches. Register a regional feed in Sources.
              </p>
            )}
          </div>

          {/* At a Glance */}
          <div className="rail-section">
            <div className="rail-section-title">At a Glance</div>
            <div className="rail-stat">
              <span className="stat-label">Total Articles</span>
              <span className="stat-value">{totalArticles}</span>
            </div>
            <div className="rail-stat">
              <span className="stat-label">Feed Sources</span>
              <span className="stat-value">{sources.length}</span>
            </div>
            <div className="rail-stat">
              <span className="stat-label">Briefings</span>
              <span className="stat-value">{briefings.length}</span>
            </div>
          </div>

          {/* Source Diversity */}
          <div className="rail-section">
            <div className="rail-section-title">
              <Layers size={12} style={{ verticalAlign: 'middle', marginRight: 4 }} />
              Source Diversity
            </div>
            {Object.keys(categoryCount).length > 0 ? (
              Object.entries(categoryCount).map(([cat, count]) => {
                const pct = totalArticles > 0 ? Math.round((count / totalArticles) * 100) : 0;
                return (
                  <div key={cat} style={{ marginBottom: 8 }}>
                    <div className="rail-stat">
                      <span className="stat-label">{cat}</span>
                      <span className="stat-value">{count} ({pct}%)</span>
                    </div>
                    <div className="diversity-bar">
                      <div className="diversity-bar-fill" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })
            ) : (
              <p style={{ fontSize: '0.78rem', color: 'var(--text-tertiary)' }}>No category data</p>
            )}
          </div>

          {/* Following / Sign-in prompt */}
          <div className="rail-section">
            <div className="rail-section-title">
              <BookOpen size={12} style={{ verticalAlign: 'middle', marginRight: 4 }} />
              Following
            </div>
            {user ? (
              followedTopics.length > 0 ? (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                  {followedTopics.map((t, i) => (
                    <span key={i} className="badge badge-accent">{t.topic_name || t.topic}</span>
                  ))}
                </div>
              ) : (
                <p style={{ fontSize: '0.78rem', color: 'var(--text-tertiary)' }}>
                  You're not following any topics yet. Follow topics from the Wire to personalize your feed.
                </p>
              )
            ) : (
              <div style={{
                padding: '12px',
                border: '1px solid var(--border)',
                borderRadius: 'var(--radius)',
                background: 'var(--bg-surface)'
              }}>
                <p style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', margin: 0, lineHeight: 1.5 }}>
                  Sign in to follow topics and get personalized news. Your preferences are private.
                </p>
              </div>
            )}
          </div>

          {/* Sponsored Ad Placement */}
          <div className="rail-section" style={{
            border: '1px solid var(--border)', padding: '16px', borderRadius: 10,
            background: 'var(--bg-surface)'
          }}>
            <div style={{
              display: 'inline-block', fontSize: '0.62rem', fontWeight: 800,
              padding: '3px 8px', background: 'var(--accent-bg)', color: 'var(--accent)',
              border: '1px solid var(--accent)', borderRadius: 4, letterSpacing: '0.08em', marginBottom: 10,
              textTransform: 'uppercase'
            }}>
              SPONSORED DISPATCH
            </div>

            {ads.length > 0 ? (
              <a
                href={ads[0].target_url || ads[0].link_url}
                target="_blank"
                rel="noreferrer"
                style={{ textDecoration: 'none', color: 'inherit', display: 'block' }}
              >
                {ads[0].image_url && (
                  <img
                    src={ads[0].image_url}
                    alt={ads[0].title}
                    style={{ width: '100%', height: 110, objectFit: 'cover', borderRadius: 6, marginBottom: 8 }}
                  />
                )}
                <h4 style={{ fontWeight: 800, fontSize: '0.9rem', color: 'var(--text)', margin: '4px 0 6px 0', lineHeight: 1.3 }}>
                  {ads[0].title}
                </h4>
                {ads[0].description && (
                  <p style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', margin: 0, marginBottom: 8, lineHeight: 1.4 }}>
                    {ads[0].description}
                  </p>
                )}
                <div style={{ fontSize: '0.75rem', color: 'var(--accent)', fontWeight: 700, display: 'flex', alignItems: 'center', gap: 4 }}>
                  Sponsored by {ads[0].sponsor_name || ads[0].advertiser_name || 'IRIS Partner'} →
                </div>
              </a>
            ) : (
              <div>
                <div style={{ fontWeight: 700, fontSize: '0.85rem', color: 'var(--text)', marginBottom: 4 }}>
                  IRIS Academic & Research Platform
                </div>
                <p style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)', margin: 0, lineHeight: 1.4 }}>
                  Transparent LLM synthesis, multi-source cross-verification & sensationalism scoring.
                </p>
              </div>
            )}
          </div>

          {/* Live Ingestion Log */}
          <div className="rail-section">
            <div className="rail-section-title" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <Activity size={12} style={{ color: 'var(--accent)' }} /> Live Ingestion Log
            </div>
            <pre style={{
              fontFamily: 'var(--font-mono)', fontSize: '0.6rem',
              color: 'var(--text-tertiary)', background: 'var(--bg-surface)',
              padding: 8, borderRadius: 'var(--radius)', border: '1px solid var(--border)',
              maxHeight: 120, overflowY: 'auto', whiteSpace: 'pre-wrap', lineHeight: 1.4
            }}>
              {ingestionLogs}
            </pre>
          </div>

        </div>
      </div>

      {selectedArticle && (
        <ArticleDetailModal
          article={selectedArticle}
          onClose={() => setSelectedArticle(null)}
        />
      )}
    </div>
  );
}
