import React, { useState, useEffect } from 'react';
import {
  ChevronDown, Globe, Flame, ShieldCheck, Clock, ExternalLink, Sparkles, Layers
} from 'lucide-react';
import TrustBadge from './TrustBadge';

const CATEGORY_TREE = [
  {
    name: 'India',
    slug: 'india',
    subcategories: [
      { name: 'Maharashtra', slug: 'maharashtra' },
      { name: 'Delhi', slug: 'delhi' },
      { name: 'Gujarat', slug: 'gujarat' },
    ]
  },
  {
    name: 'Sports',
    slug: 'sports',
    subcategories: [
      { name: 'Cricket', slug: 'cricket' },
      { name: 'Football', slug: 'football' },
      { name: 'Tennis', slug: 'tennis' },
    ]
  },
  {
    name: 'Tech',
    slug: 'technology',
    subcategories: [
      { name: 'AI & ML', slug: 'ai' },
      { name: 'Gadgets', slug: 'gadgets' },
      { name: 'Software', slug: 'software' },
    ]
  },
  { name: 'Business', slug: 'business' },
  { name: 'World', slug: 'world' },
];

const LANGUAGES = [
  { code: 'en', label: 'English' },
  { code: 'hi', label: 'हिंदी (Hindi)' },
  { code: 'ta', label: 'தமிழ் (Tamil)' },
  { code: 'te', label: 'తెలుగు (Telugu)' },
  { code: 'bn', label: 'বাংলা (Bengali)' },
  { code: 'mr', label: 'मराठी (Marathi)' },
  { code: 'gu', label: 'ગુજરાતી (Gujarati)' },
];

export default function BentoHeader({ djangoUrl, onSelectCategory, onSelectLanguage, onArticleClick }) {
  const [activeDropdown, setActiveDropdown] = useState(null);
  const [selectedLang, setSelectedLang] = useState('en');
  const [tickerArticles, setTickerArticles] = useState([]);
  const [bentoArticles, setBentoArticles] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchHeaderData = async () => {
      setLoading(true);
      try {
        const res = await fetch(`${djangoUrl}/articles/?ordering=relevance`);
        if (res.ok) {
          const data = await res.json();
          const list = data.results || data || [];
          setBentoArticles(list.slice(0, 5));
          // Filter pinned articles for ticker
          const pinned = list.filter(a => a.is_pinned);
          setTickerArticles(pinned.length ? pinned : list.slice(0, 10));
        }
      } catch (e) {
        console.error('[BentoHeader] Fetch error:', e);
      } finally {
        setLoading(false);
      }
    };
    fetchHeaderData();
  }, [djangoUrl]);

  const handleLanguageChange = (langCode) => {
    setSelectedLang(langCode);
    if (onSelectLanguage) onSelectLanguage(langCode);
  };

  const heroStory = bentoArticles[0];
  const subFeatured = bentoArticles[1];
  const sideTile1 = bentoArticles[2];
  const sideTile2 = bentoArticles[3];
  const sideTile3 = bentoArticles[4];

  return (
    <div className="bento-header-wrapper" style={{ marginBottom: 32 }}>

      {/* ====== MULTI-LEVEL NAVIGATION & LANGUAGE SWITCHER ====== */}
      <div style={{
        background: 'var(--bg-surface)',
        borderBottom: '1px solid var(--border)',
        padding: '10px 24px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        position: 'relative',
        zIndex: 100
      }}>
        {/* Category Dropdowns */}
        <div style={{ display: 'flex', gap: 20, alignItems: 'center' }}>
          {CATEGORY_TREE.map(cat => (
            <div
              key={cat.slug}
              style={{ position: 'relative' }}
              onMouseEnter={() => setActiveDropdown(cat.slug)}
              onMouseLeave={() => setActiveDropdown(null)}
            >
              <button
                className="btn btn-ghost"
                onClick={() => onSelectCategory && onSelectCategory(cat.slug)}
                style={{
                  fontSize: '0.8rem',
                  fontFamily: 'var(--font-mono)',
                  letterSpacing: '0.04em',
                  textTransform: 'uppercase',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 4
                }}
              >
                {cat.name}
                {cat.subcategories && <ChevronDown size={12} />}
              </button>

              {/* Subcategories Dropdown */}
              {cat.subcategories && activeDropdown === cat.slug && (
                <div style={{
                  position: 'absolute',
                  top: '100%',
                  left: 0,
                  background: 'var(--bg-surface)',
                  border: '1px solid var(--border)',
                  borderRadius: 'var(--radius)',
                  boxShadow: '0 8px 24px rgba(0,0,0,0.5)',
                  minWidth: 160,
                  padding: '6px 0',
                  zIndex: 200
                }}>
                  {cat.subcategories.map(sub => (
                    <button
                      key={sub.slug}
                      className="dropdown-item"
                      onClick={() => {
                        if (onSelectCategory) onSelectCategory(sub.slug);
                        setActiveDropdown(null);
                      }}
                      style={{ fontSize: '0.78rem', width: '100%', textAlign: 'left' }}
                    >
                      {sub.name}
                    </button>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Language Selector Dropdown */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <Globe size={14} style={{ color: 'var(--accent)' }} />
          <select
            className="select-field"
            value={selectedLang}
            onChange={e => handleLanguageChange(e.target.value)}
            style={{ fontSize: '0.78rem', padding: '4px 8px', background: 'var(--bg-elevated)' }}
          >
            {LANGUAGES.map(l => (
              <option key={l.code} value={l.code}>{l.label}</option>
            ))}
          </select>
        </div>
      </div>

      {/* ====== BREAKING NEWS TICKER BANNER ====== */}
      {tickerArticles.length > 0 && (
        <div className="ticker-strip" style={{ background: '#111', borderBottom: '1px solid var(--border)' }}>
          <div className="ticker-label" style={{ background: 'var(--accent)', color: '#000', fontWeight: 700 }}>
            <Flame size={12} style={{ verticalAlign: 'middle', marginRight: 4 }} /> BREAKING
          </div>
          <div className="ticker-content">
            {[...tickerArticles, ...tickerArticles].map((art, i) => (
              <span key={i} className="ticker-item" onClick={() => onArticleClick && onArticleClick(art)}>
                <span className="ticker-bullet">●</span>
                {art.title}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* ====== GEN-Z BENTO GRID HERO LAYOUT ====== */}
      {!loading && bentoArticles.length > 0 && (
        <div style={{
          padding: '24px 24px 0',
          display: 'grid',
          gridTemplateColumns: 'repeat(12, 1fr)',
          gridTemplateRows: 'repeat(2, minmax(200px, auto))',
          gap: 16
        }}>

          {/* Bento Tile 1: Hero Large Feature (Cols 1-7, Rows 1-2) */}
          {heroStory && (
            <div
              onClick={() => onArticleClick && onArticleClick(heroStory)}
              style={{
                gridColumn: 'span 7',
                gridRow: 'span 2',
                position: 'relative',
                minHeight: 380,
                borderRadius: 'var(--radius-lg)',
                overflow: 'hidden',
                cursor: 'pointer',
                border: '1px solid var(--border)',
                background: heroStory.image_url ? `url(${heroStory.image_url}) center/cover` : 'var(--bg-elevated)',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'flex-end',
                padding: 28,
                transition: 'transform 0.2s ease'
              }}
            >
              <div style={{
                position: 'absolute', inset: 0,
                background: 'linear-gradient(to top, rgba(0,0,0,0.92) 0%, rgba(0,0,0,0.4) 50%, transparent 100%)'
              }} />

              <div style={{ position: 'relative', zIndex: 2 }}>
                <div className="meta" style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 8 }}>
                  <span style={{ color: 'var(--accent)', fontWeight: 600 }}>{heroStory.source_name}</span>
                  <span>·</span>
                  <span className="badge badge-accent" style={{ fontSize: '0.6rem' }}>BENTO FEATURED</span>
                  <TrustBadge signal={heroStory.trust_signal} reason={heroStory.trust_reason} compact />
                </div>
                <h1 className="headline-xl" style={{ color: '#fff', fontSize: '1.8rem', lineHeight: 1.2, marginBottom: 10 }}>
                  {heroStory.title}
                </h1>
                <p style={{ color: 'rgba(255,255,255,0.7)', fontSize: '0.85rem', lineHeight: 1.4, marginBottom: 12 }}>
                  {(heroStory.summary || '').slice(0, 160)}…
                </p>
                <span className="meta" style={{ color: 'var(--accent)' }}>READ FULL DISPATCH →</span>
              </div>
            </div>
          )}

          {/* Bento Tile 2: Secondary Highlight (Cols 8-12, Row 1) */}
          {subFeatured && (
            <div
              onClick={() => onArticleClick && onArticleClick(subFeatured)}
              style={{
                gridColumn: 'span 5',
                gridRow: 'span 1',
                position: 'relative',
                minHeight: 180,
                borderRadius: 'var(--radius-lg)',
                overflow: 'hidden',
                cursor: 'pointer',
                border: '1px solid var(--border)',
                background: subFeatured.image_url ? `url(${subFeatured.image_url}) center/cover` : 'var(--bg-surface)',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'flex-end',
                padding: 20
              }}
            >
              <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(to top, rgba(0,0,0,0.9) 0%, transparent 100%)' }} />
              <div style={{ position: 'relative', zIndex: 2 }}>
                <div className="meta" style={{ color: 'var(--accent)', marginBottom: 4 }}>{subFeatured.source_name}</div>
                <h3 className="headline-md" style={{ color: '#fff', fontSize: '1.1rem', lineHeight: 1.25 }}>{subFeatured.title}</h3>
              </div>
            </div>
          )}

          {/* Bento Tile 3 & 4: Quick Dispatches (Cols 8-10 and 11-12, Row 2) */}
          {sideTile1 && (
            <div
              onClick={() => onArticleClick && onArticleClick(sideTile1)}
              style={{
                gridColumn: 'span 3',
                gridRow: 'span 1',
                padding: 16,
                borderRadius: 'var(--radius-lg)',
                background: 'var(--bg-surface)',
                border: '1px solid var(--border)',
                cursor: 'pointer',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between'
              }}
            >
              <div>
                <div className="meta" style={{ color: 'var(--text-tertiary)', marginBottom: 6 }}>{sideTile1.source_category || 'Wire'}</div>
                <h4 style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text)', lineHeight: 1.3 }}>{sideTile1.title}</h4>
              </div>
              <span className="meta" style={{ fontSize: '0.62rem', color: 'var(--accent)', marginTop: 8 }}>Explore →</span>
            </div>
          )}

          {sideTile2 && (
            <div
              onClick={() => onArticleClick && onArticleClick(sideTile2)}
              style={{
                gridColumn: 'span 2',
                gridRow: 'span 1',
                padding: 16,
                borderRadius: 'var(--radius-lg)',
                background: 'var(--bg-surface)',
                border: '1px solid var(--border)',
                cursor: 'pointer',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between'
              }}
            >
              <div>
                <div className="meta" style={{ color: 'var(--accent)', marginBottom: 6 }}>TRENDING</div>
                <h4 style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--text)', lineHeight: 1.3 }}>{sideTile2.title}</h4>
              </div>
              <span className="meta" style={{ fontSize: '0.62rem', color: 'var(--text-tertiary)' }}>{sideTile2.source_name}</span>
            </div>
          )}

        </div>
      )}
    </div>
  );
}
