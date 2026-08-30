import React from 'react';
import ReactDOM from 'react-dom';
import { X, ExternalLink, Bookmark, BookmarkCheck, Globe, Clock } from 'lucide-react';
import TrustBadge from './TrustBadge';
import { cleanText } from '../utils/cleanText';

export default function ArticleDetailModal({ article, onClose, isSaved, onToggleSave }) {
  if (!article) return null;

  const title = cleanText(article.title);
  const summary = cleanText(article.summary || article.content);
  const articleUrl = article.url || article.link || article.source_url || article.target_url || '#';
  const pubDate = (article.published_at || article.published_date) ? new Date(article.published_at || article.published_date).toLocaleString() : '';

  const modalContent = (
    <div
      onClick={onClose}
      style={{
        position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
        background: 'rgba(0, 0, 0, 0.55)', backdropFilter: 'blur(4px)',
        zIndex: 999999, display: 'flex', alignItems: 'center', justifyContent: 'center'
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          maxWidth: 620, width: '92%', maxHeight: '88vh',
          background: '#ffffff', color: '#0f172a',
          borderRadius: 16, border: '1px solid #cbd5e1',
          padding: 0, overflow: 'hidden',
          boxShadow: '0 25px 60px rgba(0,0,0,0.4)',
          display: 'flex', flexDirection: 'column',
          position: 'relative', fontFamily: 'sans-serif'
        }}
      >
        {/* Banner Image */}
        {article.image_url && article.image_url.startsWith('http') && (
          <div style={{ width: '100%', height: 180, overflow: 'hidden', position: 'relative', flexShrink: 0 }}>
            <img
              src={article.image_url}
              alt={title}
              style={{ width: '100%', height: '100%', objectFit: 'cover' }}
            />
            <div style={{
              position: 'absolute', inset: 0,
              background: 'linear-gradient(to top, #ffffff 0%, transparent 70%)'
            }} />
          </div>
        )}

        {/* Close Button */}
        <button
          onClick={onClose}
          style={{
            position: 'absolute', top: 16, right: 16, zIndex: 10,
            background: '#ffffff', border: '1px solid #cbd5e1',
            borderRadius: '50%', width: 32, height: 32, cursor: 'pointer',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            boxShadow: '0 2px 8px rgba(0,0,0,0.15)'
          }}
          title="Close Article Preview"
        >
          <X size={16} style={{ color: '#475569' }} />
        </button>

        {/* Modal Content Body */}
        <div style={{ padding: '24px 28px', overflowY: 'auto', flex: 1 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span style={{
                fontSize: '0.68rem', fontWeight: 800, padding: '3px 10px',
                borderRadius: 6, textTransform: 'uppercase', letterSpacing: '0.06em',
                background: 'rgba(59, 130, 246, 0.08)', color: '#3b82f6', border: '1px solid rgba(59, 130, 246, 0.2)'
              }}>
                {article.source_category || article.source_name || 'WORLD NEWS'}
              </span>
              <TrustBadge signal={article.trust_signal} reason={article.trust_reason} compact />
            </div>
          </div>

          <h2 style={{
            fontFamily: "'Playfair Display', Georgia, serif", fontSize: '1.4rem',
            fontWeight: 800, color: '#0f172a', margin: '4px 0 12px 0', lineHeight: 1.3
          }}>
            {title}
          </h2>

          <div style={{ display: 'flex', gap: 14, fontSize: '0.75rem', color: '#64748b', marginBottom: 16, fontFamily: 'var(--font-mono)' }}>
            {article.source_name && (
              <span style={{ display: 'flex', alignItems: 'center', gap: 4, fontWeight: 600 }}>
                <Globe size={13} style={{ color: '#3b82f6' }} /> {article.source_name}
              </span>
            )}
            {pubDate && (
              <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                <Clock size={13} style={{ color: '#14b8a6' }} /> {pubDate}
              </span>
            )}
          </div>

          <div style={{
            fontSize: '0.9rem', lineHeight: 1.6, color: '#334155',
            marginBottom: 20, background: '#f8fafc', padding: 16, borderRadius: 10,
            border: '1px solid #e2e8f0'
          }}>
            {summary || 'Detailed dispatch content from front-page synthesis.'}
          </div>

          {/* Action Row */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: 16, borderTop: '1px solid #e2e8f0' }}>
            <button
              onClick={() => onToggleSave && onToggleSave(article)}
              style={{
                fontSize: '0.78rem', fontWeight: 700, gap: 6, padding: '7px 14px',
                borderRadius: 8, border: `1px solid ${isSaved ? '#10b981' : '#cbd5e1'}`,
                background: isSaved ? 'rgba(16, 185, 129, 0.1)' : '#ffffff',
                color: isSaved ? '#10b981' : '#475569', cursor: 'pointer',
                display: 'flex', alignItems: 'center'
              }}
            >
              {isSaved ? <BookmarkCheck size={15} style={{ color: '#10b981' }} /> : <Bookmark size={15} style={{ color: '#f59e0b' }} />}
              {isSaved ? 'Saved in Library' : 'Save Bookmark'}
            </button>

            <a
              href={articleUrl}
              target="_blank"
              rel="noreferrer"
              style={{
                fontSize: '0.8rem', fontWeight: 700, gap: 6, padding: '8px 18px',
                textDecoration: 'none', background: '#3b82f6', color: '#ffffff',
                borderRadius: 8, display: 'flex', alignItems: 'center',
                boxShadow: '0 2px 10px rgba(59, 130, 246, 0.3)'
              }}
            >
              Read Original Article <ExternalLink size={14} style={{ color: '#ffffff' }} />
            </a>
          </div>
        </div>

      </div>
    </div>
  );

  return ReactDOM.createPortal(modalContent, document.body);
}
