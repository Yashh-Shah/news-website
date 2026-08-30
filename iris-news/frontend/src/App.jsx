import React, { useState, useEffect, useRef } from 'react';
import {
  Sun, Moon, LogOut, LogIn, Search, User, ChevronRight, ChevronLeft, Layers, RefreshCw, Sparkles, X, Megaphone, FileText, ShieldAlert, Ban, AlertTriangle, CreditCard, Zap
} from 'lucide-react';
import Dashboard from './components/Dashboard';
import FrontPageLayout from './components/FrontPageLayout';
import BentoHeader from './components/BentoHeader';
import SourceManager from './components/SourceManager';
import ArticleFeeds from './components/ArticleFeeds';
import ArticleGenerator from './components/ArticleGenerator';
import Library from './components/Library';
import AuthScreen from './components/AuthScreen';
import StoryMode from './components/StoryMode';
import AdManager from './components/AdManager';
import AdvertisePortal from './components/AdvertisePortal';
import ToastManager from './components/ToastManager';
import ENewspaperModal from './components/ENewspaperModal';
import IrisLogo from './components/IrisLogo';

const DJANGO_URL = 'http://127.0.0.1:8000/api';
const NODE_URL = 'http://127.0.0.1:5000/api';
const GOOGLE_CLIENT_ID = '1031496990950-t9627btmccbsgdg3m8q43lcb7bg3f0h0.apps.googleusercontent.com';

const AVATAR_COLORS = ['#555','#666','#777','#888','#999','#aaa','#bbb','#444'];
const getAvatarColor = (n) => AVATAR_COLORS[(n||'U').charCodeAt(0) % AVATAR_COLORS.length];

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }
  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }
  componentDidCatch(error, errorInfo) {
    console.error("Uncaught error:", error, errorInfo);
  }
  render() {
    if (this.state.hasError) {
      return (
        <div style={{ padding: 40, color: '#f5f5f5', background: '#080808', minHeight: '100vh', fontFamily: 'sans-serif' }}>
          <h2 style={{ fontFamily: 'serif', fontSize: '1.8rem', color: '#f5f5f5' }}>IRIS Newsroom — Display Error</h2>
          <p style={{ color: '#e04a4a', marginTop: 12, fontFamily: 'monospace', fontSize: '0.85rem' }}>{this.state.error?.toString()}</p>
          <button onClick={() => window.location.reload()} style={{ marginTop: 24, padding: '10px 20px', background: '#3b82f6', color: '#ffffff', border: 'none', borderRadius: 4, cursor: 'pointer', fontWeight: 600 }}>
            Reload Application
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

export default function App() {
  return (
    <ErrorBoundary>
      <MainAppContent />
    </ErrorBoundary>
  );
}

function MainAppContent() {
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem('iris_user');
    return saved ? JSON.parse(saved) : null;
  });

  const [activeTab, setActiveTab] = useState('home');
  const [selectedArticleIds, setSelectedArticleIds] = useState([]);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [pendingTab, setPendingTab] = useState(null);
  const [theme, setTheme] = useState(() => localStorage.getItem('iris_theme') || 'dark');
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [refreshTrigger, setRefreshTrigger] = useState(0);
  const [refreshingFeed, setRefreshingFeed] = useState(false);
  const [tickerArticles, setTickerArticles] = useState([]);
  const [showStoryMode, setShowStoryMode] = useState(false);
  const [selectedStoryArticle, setSelectedStoryArticle] = useState(null);
  const [showENewspaper, setShowENewspaper] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [toasts, setToasts] = useState([]);

  const addToast = (type, title, message) => {
    const id = Date.now() + Math.random();
    setToasts(prev => [...prev, { id, type, title, message }]);
  };

  const removeToast = (id) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  };

  // Expanded Navigation Bar Items
  const navItems = [
    { key: 'home', label: 'Home' },
    { key: 'discover', label: 'Wire' },
    { key: 'briefing', label: 'Briefings' },
    { key: 'library', label: 'Library' },
    { key: 'advertise', label: 'Advertise With Us' },
    ...(user && user.is_staff ? [
      { key: 'sources', label: 'Sources' },
      { key: 'ads', label: 'Ad Manager' }
    ] : [])
  ];

  const userMenuRef = useRef(null);

  const triggerRefresh = () => setRefreshTrigger(p => p + 1);
  const handleGeneratedSuccess = () => { setSelectedArticleIds([]); triggerRefresh(); };

  // Theme
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('iris_theme', theme);
  }, [theme]);

  // Close dropdowns on outside click
  useEffect(() => {
    const handle = (e) => {
      if (userMenuRef.current && !userMenuRef.current.contains(e.target)) setShowUserMenu(false);
    };
    document.addEventListener('mousedown', handle);
    return () => document.removeEventListener('mousedown', handle);
  }, []);

  // Fetch ticker headlines
  useEffect(() => {
    fetch(`${DJANGO_URL}/articles/?ordering=recency&page_size=20`)
      .then(r => r.json())
      .then(data => {
        const articles = data.results || data || [];
        setTickerArticles(articles.slice(0, 15));
      })
      .catch(() => {});
  }, [refreshTrigger]);

  const handleTabChange = (tab) => {
    const protectedTabs = ['sources', 'briefing', 'ads'];
    if (protectedTabs.includes(tab) && !user) {
      setPendingTab(tab);
      setShowAuthModal(true);
    } else {
      setActiveTab(tab);
      setShowUserMenu(false);
    }
  };

  const handleAuthSuccess = (userData) => {
    localStorage.setItem('iris_user', JSON.stringify(userData));
    setUser(userData);
    setShowAuthModal(false);
    if (pendingTab) {
      setActiveTab(pendingTab);
      setPendingTab(null);
    }
    triggerRefresh();
  };

  const handleLogout = () => {
    localStorage.removeItem('iris_user');
    setUser(null);
    setShowUserMenu(false);
    setActiveTab('home');
  };

  const handleTickerArticleClick = (article) => {
    if (!user) {
      setShowAuthModal(true);
    } else {
      setSelectedStoryArticle(article);
      setShowStoryMode(true);
    }
  };

  const handleSearchKeyDown = (e) => {
    if (e.key === 'Enter' && searchQuery.trim()) {
      setActiveTab('discover');
    }
  };

  const handleRefreshLiveFeeds = async () => {
    setRefreshingFeed(true);
    try {
      await fetch(`${DJANGO_URL}/scrape/`, { method: 'POST' });
      triggerRefresh();
      addToast('success', 'Live Feed Refreshed', 'Latest news dispatches ingested cleanly.');
    } catch (e) {
      triggerRefresh();
      addToast('info', 'Live Feed Re-synced', 'Newsroom feeds updated.');
    } finally {
      setRefreshingFeed(false);
    }
  };

  const now = new Date();
  const dateFormatted = now.toLocaleDateString('en-US', {
    weekday: 'long', month: 'long', day: 'numeric', year: 'numeric'
  });

  return (
    <div className="app-layout" style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>

      {/* ====== MASTHEAD HEADER ====== */}
      <header className="masthead">
        <div className="masthead-top">
          {/* Left: Date, Story Mode & Live Refresh */}
          <div className="masthead-date">
            <span>{dateFormatted.toUpperCase()}</span>
            <button
              onClick={() => {
                if (!user) {
                  setShowAuthModal(true);
                } else {
                  setSelectedStoryArticle(tickerArticles[0] || null);
                  setShowStoryMode(true);
                }
              }}
              className="btn btn-ghost"
              style={{ fontSize: '0.72rem', padding: '2px 8px', textTransform: 'uppercase', letterSpacing: '0.04em', gap: 4 }}
            >
              <Layers size={13} style={{ color: '#a855f7' }} /> STORY MODE
            </button>
            <button
              onClick={handleRefreshLiveFeeds}
              disabled={refreshingFeed}
              className="btn btn-ghost"
              style={{ fontSize: '0.72rem', padding: '2px 8px', textTransform: 'uppercase', letterSpacing: '0.04em', gap: 4 }}
            >
              <RefreshCw size={13} className={refreshingFeed ? 'loader-spinner' : ''} style={{ color: '#10b981' }} />
              {refreshingFeed ? 'Refreshing...' : 'Refresh Feed'}
            </button>
          </div>

          {/* Center: Branding */}
          <div style={{ padding: '4px 0' }}>
            <IrisLogo onClick={() => setActiveTab('home')} />
          </div>

          {/* Right: Search Bar & User Auth */}
          <div className="masthead-actions">
            <button
              onClick={() => setShowENewspaper(true)}
              className="btn btn-outline"
              style={{
                display: 'flex', alignItems: 'center', gap: 6,
                padding: '6px 14px', fontSize: '0.78rem', fontWeight: 600,
                borderColor: 'var(--border)', color: 'var(--text)', borderRadius: 8,
                background: 'var(--bg-surface)', cursor: 'pointer'
              }}
            >
              <FileText size={15} style={{ color: '#3b82f6' }} /> eNewspaper
            </button>

            {user ? (
              <div ref={userMenuRef} style={{ position: 'relative' }}>
                <button
                  className="btn-icon"
                  onClick={() => setShowUserMenu(!showUserMenu)}
                  style={{ display: 'flex', alignItems: 'center', gap: 8 }}
                >
                  <div className="avatar avatar-sm" style={{ background: getAvatarColor(user.username) }}>
                    {user.username[0].toUpperCase()}
                  </div>
                </button>
                {showUserMenu && (
                  <div className="dropdown">
                    <div style={{ padding: '12px 14px', borderBottom: '1px solid var(--border)' }}>
                      <div style={{ fontWeight: 600, fontSize: 14 }}>{user.username}</div>
                      <div style={{ fontSize: 12, color: 'var(--text-tertiary)' }}>
                        {user.email} {user.is_staff && <span style={{ color: 'var(--accent)' }}>(Staff Admin)</span>}
                      </div>
                    </div>
                    <button className="dropdown-item" onClick={() => setTheme(t => t === 'dark' ? 'light' : 'dark')}>
                      {theme === 'dark' ? <Sun size={15} /> : <Moon size={15} />}
                      {theme === 'dark' ? 'Light mode' : 'Dark mode'}
                    </button>
                    <div className="dropdown-divider" />
                    <button className="dropdown-item" onClick={handleLogout} style={{ color: 'var(--error)' }}>
                      <LogOut size={15} /> Sign out
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <button className="btn btn-primary" onClick={() => setShowAuthModal(true)} style={{ fontSize: '0.75rem' }}>
                <LogIn size={13} /> Sign in
              </button>
            )}
          </div>
        </div>

        {/* Navigation Bar */}
        <nav className="masthead-nav">
          {navItems.map(item => (
            <button
              key={item.key}
              className={`masthead-nav-item ${activeTab === item.key ? 'active' : ''}`}
              onClick={() => handleTabChange(item.key)}
            >
              {item.label}
            </button>
          ))}
        </nav>
      </header>

      {/* ====== BREAKING HEADLINE / ADVERTISER POLICY MARQUEE TICKER ====== */}
      {activeTab === 'advertise' ? (
        <div className="ticker-strip" style={{ background: 'var(--bg-surface)', borderBottom: '1px solid var(--border)', position: 'relative', overflow: 'hidden' }}>
          <div className="ticker-label" style={{ background: 'var(--bg-surface)', color: 'var(--text)', fontWeight: 700, zIndex: 20, flexShrink: 0, padding: '0 16px', whiteSpace: 'nowrap', display: 'flex', alignItems: 'center', gap: 4, borderRight: '1px solid var(--border)', minWidth: 120 }}>
            <ShieldAlert size={13} style={{ color: '#ef4444' }} /> AD ALERTS
          </div>
          <div className="ticker-content" style={{ display: 'flex', alignItems: 'center' }}>
            {[
              { icon: <Ban size={12} style={{ flexShrink: 0, color: '#ef4444' }} />, text: "NO GAMBLING & BETTING APPS: Online casino, sports betting, and wager platforms are strictly prohibited." },
              { icon: <AlertTriangle size={12} style={{ flexShrink: 0, color: '#f59e0b' }} />, text: "NO SPAM OR MISLEADING ADS: Sensationalist claims, clickbait scams, and fake URLs fail AI Guardrails." },
              { icon: <ShieldAlert size={12} style={{ flexShrink: 0, color: '#3b82f6' }} />, text: "AI SAFETY MODERATION: All submissions undergo real-time automated safety scanning before admin review." },
              { icon: <CreditCard size={12} style={{ flexShrink: 0, color: '#10b981' }} />, text: "TRANSPARENT PRICING & INSTANT ACTIVATION: Admin approves pricing fee, pay & launch ad immediately." },
              { icon: <Ban size={12} style={{ flexShrink: 0, color: '#ef4444' }} />, text: "NO GAMBLING & BETTING APPS: Online casino, sports betting, and wager platforms are strictly prohibited." },
              { icon: <AlertTriangle size={12} style={{ flexShrink: 0, color: '#f59e0b' }} />, text: "NO SPAM OR MISLEADING ADS: Sensationalist claims, clickbait scams, and fake URLs fail AI Guardrails." },
              { icon: <ShieldAlert size={12} style={{ flexShrink: 0, color: '#3b82f6' }} />, text: "AI SAFETY MODERATION: All submissions undergo real-time automated safety scanning before admin review." },
              { icon: <CreditCard size={12} style={{ flexShrink: 0, color: '#10b981' }} />, text: "TRANSPARENT PRICING & INSTANT ACTIVATION: Admin approves pricing fee, pay & launch ad immediately." }
            ].map((alert, i) => (
              <span key={i} className="ticker-item" style={{ color: 'var(--text)', fontWeight: 500, paddingRight: 32, whiteSpace: 'nowrap', display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                <span className="ticker-bullet" style={{ marginRight: 4 }}>{alert.icon}</span>
                {alert.text}
              </span>
            ))}
          </div>
        </div>
      ) : (
        ['home', 'wire', 'briefings'].includes(activeTab) && tickerArticles.length > 0 && (
          <div className="ticker-strip" style={{ background: 'var(--bg-surface)', borderBottom: '1px solid var(--border)', position: 'relative', overflow: 'hidden' }}>
            <div className="ticker-label" style={{ background: 'var(--bg-surface)', zIndex: 20, minWidth: 120, display: 'flex', alignItems: 'center', gap: 4, borderRight: '1px solid var(--border)' }}>
              <Zap size={12} style={{ color: '#f59e0b' }} /> BREAKING
            </div>
            <div className="ticker-content">
              {[...tickerArticles, ...tickerArticles].map((article, i) => (
                <span key={i} className="ticker-item" onClick={() => handleTickerArticleClick(article)}>
                  <span className="ticker-bullet">●</span>
                  {article.title}
                </span>
              ))}
            </div>
          </div>
        )
      )}

      {/* ====== PAGE CONTENT ====== */}
      <main style={{ flex: 1 }}>
        {activeTab === 'home' && (
          <FrontPageLayout
            djangoUrl={DJANGO_URL}
            onSelectArticle={(art) => handleTickerArticleClick(art)}
            onNavigate={handleTabChange}
          />
        )}
        {activeTab === 'discover' && (
          <ArticleFeeds
            djangoUrl={DJANGO_URL}
            selectedArticleIds={selectedArticleIds}
            onSelectionChange={setSelectedArticleIds}
            refreshTrigger={refreshTrigger}
            user={user}
            onNavigate={handleTabChange}
            initialSearch={searchQuery}
          />
        )}
        {activeTab === 'briefing' && user && (
          <ArticleGenerator
            djangoUrl={DJANGO_URL}
            selectedArticleIds={selectedArticleIds}
            onClearSelection={() => setSelectedArticleIds([])}
            onGeneratedSuccess={handleGeneratedSuccess}
          />
        )}
        {activeTab === 'library' && (
          <Library
            djangoUrl={DJANGO_URL}
            user={user}
            refreshTrigger={refreshTrigger}
          />
        )}
        {activeTab === 'advertise' && (
          <AdvertisePortal
            djangoUrl={DJANGO_URL}
            user={user}
            onNavigate={handleTabChange}
            addToast={addToast}
          />
        )}
        {activeTab === 'sources' && user && user.is_staff && (
          <SourceManager
            djangoUrl={DJANGO_URL}
            refreshTrigger={refreshTrigger}
            onRefresh={triggerRefresh}
            nodeUrl={NODE_URL}
          />
        )}
        {activeTab === 'ads' && user && user.is_staff && (
          <AdManager
            djangoUrl={DJANGO_URL}
            user={user}
            refreshTrigger={refreshTrigger}
            addToast={addToast}
          />
        )}
      </main>

      {/* ====== FOOTER ====== */}
      <footer style={{
        textAlign: 'center',
        padding: '20px 24px',
        fontSize: '0.65rem',
        fontFamily: 'var(--font-mono)',
        color: 'var(--text-muted)',
        borderTop: '1px solid var(--border)',
        letterSpacing: '0.06em',
        textTransform: 'uppercase'
      }}>
        IRIS — Intelligence · Research · Insight · Synthesis · © {now.getFullYear()}
      </footer>

      {/* ====== MOBILE BOTTOM NAV ====== */}
      <div className="bottom-nav">
        <div className="bottom-nav-inner">
          {navItems.map(item => (
            <button
              key={item.key}
              className={`bottom-nav-item ${activeTab === item.key ? 'active' : ''}`}
              onClick={() => handleTabChange(item.key)}
            >
              <span>{item.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* ====== STORY MODE OVERLAY ====== */}
      {showStoryMode && (
        <StoryMode
          djangoUrl={DJANGO_URL}
          user={user}
          initialArticle={selectedStoryArticle}
          onClose={() => { setShowStoryMode(false); setSelectedStoryArticle(null); }}
        />
      )}

      {/* ====== AUTH MODAL ====== */}
      {showAuthModal && (
        <div className="modal-overlay">
          <AuthScreen
            djangoUrl={DJANGO_URL}
            onAuthSuccess={handleAuthSuccess}
            onClose={() => { setShowAuthModal(false); setPendingTab(null); }}
          />
        </div>
      )}

      {/* ====== E-NEWSPAPER PRINT REPLICA MODAL ====== */}
      {showENewspaper && (
        <ENewspaperModal
          onClose={() => setShowENewspaper(false)}
        />
      )}

      {/* ====== HIGH-END TOAST NOTIFICATION CONTAINER ====== */}
      <ToastManager toasts={toasts} onDismiss={removeToast} />
    </div>
  );
}
