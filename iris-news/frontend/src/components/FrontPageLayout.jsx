import React, { useState, useEffect } from 'react';
import {
  Search, MapPin, Globe, Flame, TrendingUp, ShieldCheck, ChevronRight, Layers, Sparkles, Filter
} from 'lucide-react';
import TrustBadge from './TrustBadge';
import { cleanText } from '../utils/cleanText';

const QUICK_LOCATIONS = [
  { label: 'IN · Delhi', location: 'Delhi', country: 'IN' },
  { label: 'IN · Mumbai', location: 'Mumbai', country: 'IN' },
  { label: 'US · New York', location: 'New York', country: 'US' },
  { label: 'UK · London', location: 'London', country: 'UK' },
  { label: 'JP · Tokyo', location: 'Tokyo', country: 'JP' },
  { label: 'AU · Sydney', location: 'Sydney', country: 'AU' },
  { label: 'AE · Dubai', location: 'Dubai', country: 'AE' },
];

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

const DEFAULT_SIDEBAR_ADS = [
  {
    badge: "SPONSORED GADGET",
    title: "Galaxy AI Phone 16 Pro — Spatial Computing Edition",
    description: "Experience real-time neural translation, 200MP camera, and 48-hour battery performance.",
    image: "https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?w=600&auto=format&fit=crop",
    linkText: "Order Now ↗",
    url: "https://antigravity.google",
    sponsor_name: "Samsung"
  },
  {
    badge: "PROMOTED TECH",
    title: "CyberShield Zero-Trust Cloud Guard",
    description: "Protect your enterprise API data streams with autonomous threat isolation and sub-ms latency.",
    image: "https://images.unsplash.com/photo-1550751827-4bd374c3f58b?w=600&auto=format&fit=crop",
    linkText: "Explore Shield Pro ↗",
    url: "https://antigravity.google",
    sponsor_name: "CyberShield"
  },
  {
    badge: "QUANTUM ANALYTICS",
    title: "Quantum Trade AI — High-Frequency Market Terminal",
    description: "Harness neural sentiment analysis on global financial news to detect market shifts ahead of time.",
    image: "https://images.unsplash.com/photo-1590283603385-17ffb3a7f29f?w=600&auto=format&fit=crop",
    linkText: "Start Free Trial ↗",
    url: "https://antigravity.google",
    sponsor_name: "Quantum AI"
  }
];

export default function FrontPageLayout({ djangoUrl, onSelectArticle, onNavigate }) {
  const [articles, setArticles] = useState([]);
  const [tickerArticles, setTickerArticles] = useState([]);
  const [ads, setAds] = useState([]);
  const [selectedLocation, setSelectedLocation] = useState('Global');
  const [selectedLanguage, setSelectedLanguage] = useState('All');
  const [locationSearch, setLocationSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [sidebarAdIndex, setSidebarAdIndex] = useState(0);
  const [rightAdIndex, setRightAdIndex] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setSidebarAdIndex((prev) => (prev + 1) % (activeAdList.length || 1));
      setRightAdIndex((prev) => (prev + 1) % (activeAdList.length || 1));
    }, 6000);
    return () => clearInterval(timer);
  }, [ads]);

  useEffect(() => {
    fetchDispatches();
  }, [selectedLocation, selectedLanguage]);

  const fetchDispatches = async () => {
    setLoading(true);
    try {
      let url = `${djangoUrl}/articles/?ordering=relevance`;
      if (selectedLocation && selectedLocation !== 'Global') {
        url += `&location=${encodeURIComponent(selectedLocation)}`;
      }
      if (selectedLanguage && selectedLanguage !== 'All') {
        url += `&language=${encodeURIComponent(selectedLanguage)}`;
      }

      const [artRes, adRes] = await Promise.all([
        fetch(url),
        fetch(`${djangoUrl}/ads/`)
      ]);

      if (artRes.ok) {
        const data = await artRes.json();
        const list = Array.isArray(data) ? data : (data.results || []);
        setArticles(list);
        const pinned = list.filter(a => a.is_pinned);
        setTickerArticles(pinned.length ? pinned : list.slice(0, 10));
      }

      if (adRes.ok) {
        const data = await adRes.json();
        const list = Array.isArray(data) ? data : (data.results || []);
        setAds(list.filter(a => a.is_active || a.status === 'ACTIVE'));
      }
    } catch (e) {
      console.error('[FrontPageLayout] Fetch error:', e);
    } finally {
      setLoading(false);
    }
  };

  const handleLocationSubmit = (e) => {
    e.preventDefault();
    if (locationSearch.trim()) {
      setSelectedLocation(locationSearch.trim());
    }
  };

  const dynamicUserAds = ads
    .filter(a => (a.is_active || a.active || a.status === 'ACTIVE') && a.status !== 'DEACTIVATED' && a.status !== 'REJECTED')
    .map(a => ({
      badge: "VERIFIED ADVERTISER",
      title: cleanText(a.title),
      description: cleanText(a.description) || "Sponsored advertisement on IRIS Newsroom",
      image: a.image_url || "https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?w=600&auto=format&fit=crop",
      linkText: "Learn More ↗",
      url: a.target_url || "https://iris.news",
      sponsor_name: a.sponsor_name || "Sponsor"
    }));

  const activeAdList = dynamicUserAds.length > 0 ? [...dynamicUserAds, ...DEFAULT_SIDEBAR_ADS] : DEFAULT_SIDEBAR_ADS;
  const currentSidebarAd = activeAdList[sidebarAdIndex % activeAdList.length];

  const heroCard = articles[0];
  const bentoSecondary = articles.slice(1, 4);
  const fastNewsFeed = articles.slice(4, 12);
  const sponsoredAd = activeAdList[0];

  return (
    <div style={{ background: 'var(--bg)', color: 'var(--text)', minHeight: '100vh' }}>

      {/* ====== COMPACT LOCATION & MAP SELECTION SEARCH BAR ====== */}
      <div style={{
        background: 'var(--bg-surface)', borderBottom: '1px solid var(--border)',
        padding: '8px 24px', display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        flexWrap: 'wrap', gap: 12
      }}>
        {/* Search Bar */}
        <form onSubmit={handleLocationSubmit} style={{ display: 'flex', alignItems: 'center', gap: 8, flex: 1, maxWidth: 420 }}>
          <div style={{ position: 'relative', width: '100%' }}>
            <MapPin size={15} style={{ position: 'absolute', left: 10, top: 8, color: '#3b82f6' }} />
            <input
              type="text"
              className="input-field"
              placeholder="Search local news by city, state, or country..."
              value={locationSearch}
              onChange={(e) => setLocationSearch(e.target.value)}
              style={{ paddingLeft: 32, fontSize: '0.78rem', height: 32, borderRadius: 6 }}
            />
          </div>
          <button
            type="submit"
            style={{
              background: '#3b82f6', color: '#ffffff', border: 'none',
              borderRadius: 6, padding: '0 14px', height: 32, fontSize: '0.75rem',
              fontWeight: 700, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 4,
              boxShadow: '0 2px 8px rgba(59, 130, 246, 0.3)'
            }}
          >
            Locate
          </button>
        </form>

        {/* Quick-Location Chips */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, overflowX: 'auto' }}>
          <span className="meta" style={{ fontSize: '0.65rem', color: 'var(--text-tertiary)' }}>QUICK LOCATIONS:</span>
          <button
            type="button"
            onClick={() => { setSelectedLocation('Global'); setLocationSearch(''); }}
            style={{
              fontSize: '0.72rem', padding: '3px 10px', borderRadius: 20, cursor: 'pointer',
              background: selectedLocation === 'Global' ? 'rgba(59, 130, 246, 0.12)' : 'transparent',
              color: selectedLocation === 'Global' ? '#3b82f6' : 'var(--text-secondary)',
              border: selectedLocation === 'Global' ? '1px solid #3b82f6' : '1px solid var(--border)',
              fontWeight: selectedLocation === 'Global' ? 700 : 500,
              display: 'flex', alignItems: 'center', gap: 4
            }}
          >
            <Globe size={13} style={{ color: selectedLocation === 'Global' ? '#3b82f6' : '#14b8a6' }} /> Global
          </button>
          {QUICK_LOCATIONS.map((loc) => {
            const isActive = selectedLocation === loc.location;
            return (
              <button
                key={loc.label}
                type="button"
                onClick={() => { setSelectedLocation(loc.location); setLocationSearch(loc.location); }}
                style={{
                  fontSize: '0.72rem', padding: '3px 10px', borderRadius: 20, cursor: 'pointer',
                  background: isActive ? 'rgba(59, 130, 246, 0.12)' : 'transparent',
                  color: isActive ? '#3b82f6' : 'var(--text-secondary)',
                  border: isActive ? '1px solid #3b82f6' : '1px solid var(--border)',
                  fontWeight: isActive ? 700 : 500
                }}
              >
                {loc.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* ====== THREE-COLUMN FRONT-PAGE GRID ====== */}
      <div style={{
        maxWidth: 1400, margin: '0 auto', padding: '24px 16px',
        display: 'grid', gridTemplateColumns: '220px 1fr 340px', gap: 24
      }}>

        {/* LEFT COLUMN: Navigation Sidebar & Local Widgets */}
        <aside style={{ borderRight: '1px solid var(--border)', paddingRight: 16 }}>
          <div style={{ marginBottom: 24 }}>
            <div className="meta" style={{ color: 'var(--accent)', marginBottom: 12 }}>NAVIGATION</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              {[
                { label: 'Headlines', slug: '' },
                { label: 'India Regional', slug: 'India' },
                { label: 'World News', slug: 'World' },
                { label: 'Tech & AI', slug: 'Technology' },
                { label: 'Markets & Economy', slug: 'Finance' },
                { label: 'Sports', slug: 'Sports' }
              ].map((item) => (
                <button
                  key={item.label}
                  onClick={() => {
                    if (item.slug) {
                      setLoading(true);
                      fetch(`${djangoUrl}/articles/?category=${encodeURIComponent(item.slug)}`)
                        .then(r => r.json())
                        .then(data => {
                          setArticles(Array.isArray(data) ? data : (data.results || []));
                          setLoading(false);
                        }).catch(() => setLoading(false));
                    } else {
                      fetchNews();
                    }
                  }}
                  className="btn btn-ghost"
                  style={{ justifyContent: 'space-between', fontSize: '0.8rem', padding: '8px 10px' }}
                >
                  <span>{item.label}</span>
                  <ChevronRight size={14} style={{ color: 'var(--text-tertiary)' }} />
                </button>
              ))}
            </div>
          </div>

          <div style={{ background: 'var(--bg-surface)', border: '1px solid var(--border)', borderRadius: 'var(--radius)', padding: 16 }}>
            <div className="meta" style={{ color: 'var(--accent)', marginBottom: 6 }}>GEOTARGETED REGION</div>
            <div style={{ fontSize: '0.9rem', fontWeight: 700, color: 'var(--text)' }}>
              <MapPin size={14} style={{ verticalAlign: 'middle' }} /> {selectedLocation}
            </div>
            <div style={{ fontSize: '0.72rem', color: 'var(--text-tertiary)', marginTop: 4 }}>
              Showing verified local dispatches for {selectedLocation}.
            </div>
            
            {/* Single Swiping Image Marketing Ad Box (Stuck in Left Sidebar) */}
            <div style={{ marginTop: 20 }}>
              <div style={{
                background: 'var(--bg-surface)', border: '1px solid var(--border)',
                borderRadius: 'var(--radius)', overflow: 'hidden'
              }}>
                <div style={{ position: 'relative', height: 140 }}>
                  <img
                    src={currentSidebarAd?.image || 'https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?w=600&auto=format&fit=crop'}
                    alt={currentSidebarAd?.title}
                    style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                  />
                  <span style={{
                    position: 'absolute', top: 8, left: 8, background: 'var(--accent)', color: '#fff',
                    fontSize: '0.58rem', fontWeight: 800, padding: '2px 6px', borderRadius: 4, letterSpacing: '0.06em'
                  }}>
                    {currentSidebarAd?.badge || 'SPONSORED'}
                  </span>

                  {/* Swiping Controls */}
                  <div style={{
                    position: 'absolute', bottom: 8, right: 8, display: 'flex', alignItems: 'center', gap: 6,
                    background: 'rgba(0,0,0,0.75)', borderRadius: 20, padding: '2px 8px'
                  }}>
                    <button
                      onClick={() => setSidebarAdIndex((prev) => (prev - 1 + activeAdList.length) % activeAdList.length)}
                      style={{ background: 'none', border: 'none', color: '#fff', cursor: 'pointer', padding: '0 4px', fontSize: '0.95rem' }}
                      title="Previous Ad"
                    >
                      ‹
                    </button>
                    <button
                      onClick={() => setSidebarAdIndex((prev) => (prev + 1) % activeAdList.length)}
                      style={{ background: 'none', border: 'none', color: '#fff', cursor: 'pointer', padding: '0 4px', fontSize: '0.95rem' }}
                      title="Next Ad"
                    >
                      ›
                    </button>
                  </div>
                </div>
                <div style={{ padding: 12 }}>
                  <div style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--text)', marginBottom: 4 }}>
                    {cleanText(currentSidebarAd?.title)}
                  </div>
                  <p style={{ fontSize: '0.72rem', color: 'var(--text-secondary)', lineHeight: 1.4, marginBottom: 8 }}>
                    {cleanText(currentSidebarAd?.description)}
                  </p>
                  <a
                    href={currentSidebarAd?.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{ fontSize: '0.72rem', color: 'var(--accent)', fontWeight: 700, textDecoration: 'none', display: 'flex', alignItems: 'center', gap: 4 }}
                  >
                    {currentSidebarAd?.linkText || 'Learn More ↗'}
                  </a>
                </div>
              </div>
            </div>
          </div>
        </aside>

        {/* MIDDLE COLUMN (MAIN FOCUS): Bento-Grid Hero Headlines */}
        <main style={{ flex: 1 }}>
          {loading ? (
            <div style={{ padding: 40, textAlign: 'center', color: 'var(--text-tertiary)', fontFamily: 'var(--font-mono)' }}>
              Loading IRIS Dispatches…
            </div>
          ) : heroCard ? (
            <>
              {/* Big Lead Hero Tile */}
              <div
                onClick={() => onSelectArticle && onSelectArticle(heroCard)}
                style={{
                  position: 'relative', minHeight: 380, borderRadius: 'var(--radius-lg)',
                  overflow: 'hidden', cursor: 'pointer', marginBottom: 20,
                  border: '1px solid var(--border)',
                  display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', padding: 28,
                  background: `url(${getArticleImage(heroCard)}) center/cover no-repeat`
                }}
              >
                <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(to top, rgba(0,0,0,0.92) 0%, rgba(0,0,0,0.3) 60%, transparent 100%)' }} />

                <div style={{ position: 'relative', zIndex: 2 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
                    <span style={{ background: '#9333ea', color: '#ffffff', fontSize: '0.62rem', fontWeight: 800, padding: '3px 8px', borderRadius: 4, letterSpacing: '0.04em' }}>TOP STORY</span>
                    <span style={{ fontSize: '0.72rem', color: '#f4f4f5', background: 'rgba(0,0,0,0.65)', border: '1px solid rgba(255,255,255,0.2)', padding: '2px 8px', borderRadius: 4, fontFamily: 'var(--font-mono)' }}>{heroCard.source_name}</span>
                    <TrustBadge signal={heroCard.trust_signal} reason={heroCard.trust_reason} compact />
                  </div>

                  <h1 className="headline-xl" style={{ color: '#fff', fontSize: '1.75rem', lineHeight: 1.25, marginBottom: 10 }}>
                    {cleanText(heroCard.title)}
                  </h1>

                  <p style={{ color: '#d1d5db', fontSize: '0.88rem', lineHeight: 1.5, maxHeight: 60, overflow: 'hidden' }}>
                    {cleanText(heroCard.summary || heroCard.content)}
                  </p>
                </div>
              </div>

              {/* Bento Secondary 3-Grid */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 16, marginBottom: 24 }}>
                {bentoSecondary.map((art) => (
                  <div
                    key={art.id}
                    onClick={() => onSelectArticle && onSelectArticle(art)}
                    style={{
                      background: 'var(--bg-surface)', border: '1px solid var(--border)',
                      borderRadius: 'var(--radius)', overflow: 'hidden', cursor: 'pointer',
                      display: 'flex', flexDirection: 'column'
                    }}
                  >
                    <div style={{ height: 130, position: 'relative', overflow: 'hidden' }}>
                      <img
                        src={getArticleImage(art)}
                        alt={art.title}
                        style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                      />
                      <span className="badge badge-accent" style={{ position: 'absolute', top: 8, right: 8, fontSize: '0.6rem', padding: '2px 6px', background: 'rgba(0,0,0,0.85)', color: 'var(--accent)', border: '1px solid var(--accent)' }}>
                        {art.source_category || art.category || 'NEWS'}
                      </span>
                    </div>

                    <div style={{ padding: 14, flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                      <div>
                        <div className="meta" style={{ marginBottom: 6, fontSize: '0.68rem' }}>{art.source_name}</div>
                        <h3 className="headline-sm" style={{ fontSize: '0.92rem', lineHeight: 1.3, color: 'var(--text)' }}>
                          {cleanText(art.title)}
                        </h3>
                      </div>
                      <div style={{ marginTop: 12, paddingTop: 8, borderTop: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <TrustBadge signal={art.trust_signal} reason={art.trust_reason} compact />
                        <span style={{ fontSize: '0.68rem', color: 'var(--text-tertiary)' }}>{art.read_time_mins || 2} min read</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <div style={{
              padding: '48px 24px', textAlign: 'center', background: 'var(--bg-surface)',
              border: '1px solid var(--border)', borderRadius: 'var(--radius-lg)'
            }}>
              <h3 style={{ fontFamily: 'serif', fontSize: '1.4rem', color: 'var(--text)' }}>No dispatches available</h3>
              <p style={{ color: 'var(--text-tertiary)', fontSize: '0.85rem' }}>Select a different location or language filter.</p>
            </div>
          )}
        </main>

        {/* RIGHT COLUMN (SIDEBAR): Compact Fast-News Feed & Ad Widgets */}
        <aside style={{ borderLeft: '1px solid var(--border)', paddingLeft: 16 }}>
          <div className="rail-section">
            <div className="rail-section-title" style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 12 }}>
              <Flame size={14} style={{ color: '#ef4444' }} /> FAST WIRE FEED
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {fastNewsFeed.map((art) => (
                <div
                  key={art.id}
                  onClick={() => onSelectArticle && onSelectArticle(art)}
                  style={{
                    padding: 12, borderRadius: 'var(--radius)', background: 'var(--bg-surface)',
                    border: '1px solid var(--border)', cursor: 'pointer'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 }}>
                    <span style={{ fontSize: '0.68rem', color: 'var(--accent)', fontFamily: 'var(--font-mono)' }}>{art.source_name}</span>
                    <span style={{ fontSize: '0.65rem', color: 'var(--text-tertiary)' }}>WIRE</span>
                  </div>
                  <h5 style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--text)', lineHeight: 1.3 }}>
                    {cleanText(art.title)}
                  </h5>
                </div>
              ))}
            </div>
          </div>

          {/* Sliding Text-Format Sponsored Ad Widget */}
          {activeAdList.length > 0 && (() => {
            const currentRightAd = activeAdList[rightAdIndex % activeAdList.length];
            return (
              <div style={{
                background: 'var(--bg-surface)', border: '1px solid var(--border)',
                borderRadius: 'var(--radius)', padding: 14, marginTop: 16
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                  <span className="badge" style={{ fontSize: '0.58rem', padding: '1px 6px', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                    SPONSORED
                  </span>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.85rem', color: 'var(--text-tertiary)' }}>
                    <button
                      onClick={() => setRightAdIndex((prev) => (prev - 1 + activeAdList.length) % activeAdList.length)}
                      style={{ background: 'none', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer', padding: '0 4px', fontSize: '0.95rem' }}
                      title="Previous Ad"
                    >
                      ‹
                    </button>
                    <button
                      onClick={() => setRightAdIndex((prev) => (prev + 1) % activeAdList.length)}
                      style={{ background: 'none', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer', padding: '0 4px', fontSize: '0.95rem' }}
                      title="Next Ad"
                    >
                      ›
                    </button>
                  </div>
                </div>

                <h4 style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--text)', margin: '0 0 4px 0', lineHeight: 1.35 }}>
                  {cleanText(currentRightAd?.title)}
                </h4>

                <div style={{ fontSize: '0.68rem', color: 'var(--text-tertiary)', marginBottom: 6 }}>
                  By {currentRightAd?.sponsor_name || 'Verified Sponsor'}
                </div>

                {currentRightAd?.description && (
                  <p style={{ fontSize: '0.72rem', color: 'var(--text-secondary)', lineHeight: 1.4, margin: '0 0 10px 0' }}>
                    {cleanText(currentRightAd.description)}
                  </p>
                )}

                <button
                  onClick={() => onNavigate && onNavigate('advertise')}
                  className="btn btn-outline"
                  style={{ width: '100%', justifyContent: 'center', fontSize: '0.72rem', padding: '6px 10px' }}
                >
                  Advertise With Us →
                </button>
              </div>
            );
          })()}
        </aside>

      </div>
    </div>
  );
}
