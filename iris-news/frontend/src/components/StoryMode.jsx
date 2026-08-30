import React, { useState, useEffect, useCallback } from 'react';
import { X, ChevronUp, ChevronDown, Bookmark, BookmarkCheck, Clock, Layers, Globe, Volume2, Play, Pause } from 'lucide-react';
import TrustBadge from './TrustBadge';
import { cleanText } from '../utils/cleanText';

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

export default function StoryMode({ djangoUrl, user, onClose, initialArticle }) {
  const [articles, setArticles] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [savedIds, setSavedIds] = useState(new Set());
  const [saving, setSaving] = useState(false);
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);

  useEffect(() => {
    const fetchArticles = async () => {
      setLoading(true);
      try {
        const res = await fetch(`${djangoUrl}/articles/?ordering=relevance`);
        if (res.ok) {
          const data = await res.json();
          const list = data.results || data || [];
          setArticles(list);
          if (initialArticle) {
            const foundIdx = list.findIndex(a => a.id === initialArticle.id);
            if (foundIdx !== -1) setCurrentIndex(foundIdx);
          }
        }
      } catch (e) {
        console.error('[StoryMode] Fetch error:', e);
      } finally {
        setLoading(false);
      }
    };
    fetchArticles();
  }, [djangoUrl, initialArticle]);

  // Auto-stop speech synthesis on unmount, close, or tab switch
  useEffect(() => {
    return () => {
      if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  useEffect(() => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setIsPlayingAudio(false);
  }, [currentIndex]);

  // Track reading history
  useEffect(() => {
    if (!user?.access || articles.length === 0) return;
    const art = articles[currentIndex];
    if (!art) return;

    fetch(`${djangoUrl}/reading-history/`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${user.access}`
      },
      body: JSON.stringify({ article_id: art.id })
    }).catch(() => {});
  }, [currentIndex, articles, djangoUrl, user]);

  const handleNext = useCallback(() => {
    setIsPlayingAudio(false);
    setCurrentIndex(prev => Math.min(prev + 1, articles.length - 1));
  }, [articles.length]);

  const handlePrev = useCallback(() => {
    setIsPlayingAudio(false);
    setCurrentIndex(prev => Math.max(prev - 1, 0));
  }, []);

  const toggleSave = async (e, articleId) => {
    e.stopPropagation();
    if (!user?.access) return;

    setSaving(true);
    try {
      if (savedIds.has(articleId)) {
        await fetch(`${djangoUrl}/saved/${articleId}/`, {
          method: 'DELETE',
          headers: { 'Authorization': `Bearer ${user.access}` }
        });
        setSavedIds(prev => {
          const next = new Set(prev);
          next.delete(articleId);
          return next;
        });
      } else {
        await fetch(`${djangoUrl}/saved/`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${user.access}`
          },
          body: JSON.stringify({ article_id: articleId })
        });
        setSavedIds(prev => new Set(prev).add(articleId));
      }
    } catch (e) {
      console.error('[StoryMode] Save error:', e);
    } finally {
      setSaving(false);
    }
  };

  const toggleAudio = (e) => {
    e.stopPropagation();
    if ('speechSynthesis' in window) {
      if (isPlayingAudio) {
        window.speechSynthesis.cancel();
        setIsPlayingAudio(false);
      } else {
        const currentArt = articles[currentIndex];
        if (!currentArt) return;
        const text = `${currentArt.title}. ${currentArt.summary || ''}`;
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.rate = 1.0;
        utterance.onend = () => setIsPlayingAudio(false);
        utterance.onerror = () => setIsPlayingAudio(false);
        window.speechSynthesis.cancel();
        window.speechSynthesis.speak(utterance);
        setIsPlayingAudio(true);
      }
    }
  };

  if (loading) {
    return (
      <div style={{ position: 'fixed', inset: 0, zIndex: 9999, background: '#080808', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ color: 'var(--accent)', fontFamily: 'var(--font-mono)', fontSize: '0.85rem' }}>
          Loading Story Mode…
        </div>
      </div>
    );
  }

  if (articles.length === 0) {
    return (
      <div style={{ position: 'fixed', inset: 0, zIndex: 9999, background: '#080808', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <button onClick={onClose} style={{ position: 'absolute', top: 20, right: 20, color: '#fff', background: 'none', border: 'none', cursor: 'pointer' }}>
          <X size={24} />
        </button>
        <div className="empty-state">
          <div className="empty-icon"><Layers size={32} style={{ color: 'var(--text-tertiary)' }} /></div>
          <div className="empty-title">No Stories Available</div>
        </div>
      </div>
    );
  }

  const currentArt = articles[currentIndex];
  const isSaved = savedIds.has(currentArt.id);
  const imageUrl = getArticleImage(currentArt);

  const handleCloseStory = () => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setIsPlayingAudio(false);
    onClose();
  };

  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 9999, overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      
      {/* 1. Transparent Glass Blur Backdrop allowing background page to show through */}
      <div style={{
        position: 'absolute', inset: 0,
        background: 'rgba(8, 8, 12, 0.55)',
        backdropFilter: 'blur(24px) saturate(150%)',
        WebkitBackdropFilter: 'blur(24px) saturate(150%)'
      }} />

      {/* Ambient Lead Image Blur Highlight */}
      <div style={{
        position: 'absolute', inset: -50,
        backgroundImage: `url(${imageUrl})`,
        backgroundSize: 'cover', backgroundPosition: 'center',
        filter: 'blur(50px) opacity(0.25)',
        transform: 'scale(1.1)',
        transition: 'background-image 0.5s ease',
        pointerEvents: 'none'
      }} />

      {/* Top Navigation Bar */}
      <div style={{
        position: 'absolute', top: 0, left: 0, right: 0,
        padding: '16px 24px', display: 'flex', justifyContent: 'space-between', alignItems: 'center',
        zIndex: 10
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#f5f5f5', fontSize: '0.8rem', fontFamily: 'var(--font-mono)' }}>
          <Layers size={16} style={{ color: 'var(--accent)' }} />
          <span>STORY MODE · {currentIndex + 1} OF {articles.length}</span>
        </div>

        <button
          onClick={handleCloseStory}
          style={{
            background: 'rgba(255, 255, 255, 0.1)', border: '1px solid rgba(255, 255, 255, 0.2)',
            color: '#fff', borderRadius: '50%', width: 36, height: 36, display: 'flex', alignItems: 'center', justifyContent: 'center',
            cursor: 'pointer', transition: 'background 0.2s'
          }}
        >
          <X size={20} />
        </button>
      </div>

      {/* 2. Elevated Unblurred Center Story Card in a Fixed Box */}
      <div className="bg-slate-900/60 backdrop-blur-md border border-slate-700/40 shadow-2xl rounded-2xl" style={{
        position: 'relative', zIndex: 5,
        width: '90%', maxWidth: '560px', height: '560px', maxHeight: '88vh',
        background: 'rgba(15, 23, 42, 0.94)',
        backdropFilter: 'blur(16px)',
        border: '1px solid rgba(51, 65, 85, 0.5)',
        borderRadius: '20px',
        boxShadow: '0 24px 60px rgba(0, 0, 0, 0.9)',
        overflow: 'hidden',
        display: 'flex', flexDirection: 'column'
      }}>
        {/* Card Header Image */}
        <div style={{ height: 190, width: '100%', position: 'relative', overflow: 'hidden', flexShrink: 0 }}>
          <img
            src={imageUrl}
            alt={currentArt.title}
            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
          />
          <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(to top, rgba(15, 23, 42, 0.95) 0%, transparent 60%)' }} />
          
          <span style={{
            position: 'absolute', top: 14, left: 14, background: 'rgba(15, 23, 42, 0.85)',
            color: '#38bdf8', fontSize: '0.65rem', fontWeight: 800, padding: '3px 10px',
            borderRadius: 6, border: '1px solid rgba(56, 189, 248, 0.3)', textTransform: 'uppercase'
          }}>
            {currentArt.source_category || 'GLOBAL'}
          </span>
        </div>

        {/* Card Content Body - Fixed Height Scrollable Box */}
        <div style={{ padding: '20px 24px', flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
              <span style={{ fontSize: '0.72rem', color: '#94a3b8', fontFamily: 'var(--font-mono)', fontWeight: 600 }}>
                {currentArt.source_name}
              </span>
              <span style={{ fontSize: '0.68rem', color: '#64748b', fontFamily: 'var(--font-mono)' }}>
                VERIFIED DISPATCH
              </span>
            </div>

            <h2 style={{ fontFamily: "'Playfair Display', Georgia, serif", fontSize: '1.35rem', lineHeight: 1.3, fontWeight: 700, color: '#ffffff', marginBottom: 10 }}>
              {cleanText(currentArt.title)}
            </h2>

            <p style={{
              color: '#cbd5e1', fontSize: '0.86rem', lineHeight: 1.55, marginBottom: 16,
              display: '-webkit-box', WebkitLineClamp: 4, WebkitBoxOrient: 'vertical', overflow: 'hidden'
            }}>
              {cleanText(currentArt.summary || currentArt.content) || 'No summary available.'}
            </p>
          </div>

          <div>
            {/* Audio Player Control Widget (Fixed 60-Sec AI Overview) */}
            <div style={{
              background: 'rgba(30, 41, 59, 0.8)', border: '1px solid rgba(56, 189, 248, 0.25)',
              borderRadius: '12px', padding: '12px 16px', display: 'flex', alignItems: 'center', justifyContent: 'space-between',
              marginBottom: 14
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <div style={{ width: 36, height: 36, borderRadius: '50%', background: 'rgba(56, 189, 248, 0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                  <Volume2 size={18} style={{ color: '#38bdf8' }} />
                </div>
                <div>
                  <div style={{ fontSize: '0.8rem', fontWeight: 800, color: '#f8fafc', letterSpacing: '0.04em' }}>60-SEC AI OVERVIEW</div>
                  <div style={{ fontSize: '0.7rem', color: '#94a3b8', marginTop: 1 }}>
                    {isPlayingAudio ? '● Playing Audio Synthesis...' : 'Listen to 60-second Audio Summary'}
                  </div>
                </div>
              </div>
              <button
                onClick={toggleAudio}
                style={{
                  background: isPlayingAudio ? '#ef4444' : '#3b82f6',
                  color: '#ffffff',
                  border: 'none', borderRadius: '50%', width: 38, height: 38,
                  display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer',
                  boxShadow: isPlayingAudio ? '0 4px 12px rgba(239, 68, 68, 0.4)' : '0 4px 12px rgba(59, 130, 246, 0.4)'
                }}
                title={isPlayingAudio ? 'Stop Audio' : 'Play 60-Sec AI Overview'}
              >
                {isPlayingAudio ? <Pause size={17} fill="#fff" /> : <Play size={17} fill="#fff" style={{ marginLeft: 2 }} />}
              </button>
            </div>

            {/* Action Row — Prominent Bookmark Button */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingTop: 10, borderTop: '1px solid rgba(51, 65, 85, 0.5)' }}>
              <a
                href={currentArt.url}
                target="_blank"
                rel="noopener noreferrer"
                style={{ fontSize: '0.78rem', color: '#38bdf8', fontWeight: 600, textDecoration: 'none' }}
              >
                Read Original Article →
              </a>

              <button
                onClick={(e) => toggleSave(e, currentArt.id)}
                disabled={saving}
                style={{
                  background: isSaved ? 'rgba(16, 185, 129, 0.15)' : 'rgba(245, 158, 11, 0.12)',
                  border: `1px solid ${isSaved ? '#10b981' : '#f59e0b'}`,
                  borderRadius: 8, padding: '5px 12px',
                  color: isSaved ? '#10b981' : '#f59e0b',
                  cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6,
                  fontSize: '0.78rem', fontWeight: 700
                }}
              >
                {isSaved ? <BookmarkCheck size={15} style={{ color: '#10b981' }} /> : <Bookmark size={15} style={{ color: '#f59e0b' }} />}
                <span>{isSaved ? 'Saved' : 'Bookmark'}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Card Stack Navigation Controls */}
        <div style={{
          padding: '14px 24px', background: 'rgba(15, 23, 42, 0.95)', borderTop: '1px solid rgba(51, 65, 85, 0.4)',
          display: 'flex', alignItems: 'center', justifyContent: 'space-between'
        }}>
          <button
            onClick={handlePrev}
            disabled={currentIndex === 0}
            style={{
              opacity: currentIndex === 0 ? 0.35 : 1,
              fontSize: '0.78rem',
              display: 'flex', alignItems: 'center', gap: 6,
              background: 'rgba(255, 255, 255, 0.08)',
              border: '1px solid rgba(255, 255, 255, 0.15)',
              color: '#ffffff',
              padding: '7px 14px',
              borderRadius: '8px',
              fontWeight: 600,
              cursor: currentIndex === 0 ? 'not-allowed' : 'pointer'
            }}
          >
            ← Previous Story
          </button>
          <button
            onClick={handleNext}
            disabled={currentIndex === articles.length - 1}
            style={{
              opacity: currentIndex === articles.length - 1 ? 0.35 : 1,
              fontSize: '0.78rem',
              display: 'flex', alignItems: 'center', gap: 6,
              background: '#9333ea',
              color: '#ffffff',
              border: 'none',
              padding: '7px 16px',
              borderRadius: '8px',
              fontWeight: 600,
              cursor: currentIndex === articles.length - 1 ? 'not-allowed' : 'pointer'
            }}
          >
            Next Story →
          </button>
        </div>

      </div>
    </div>
  );
}
