import React from 'react';
import { X, Newspaper, Sparkles, Calendar, Layers, Printer } from 'lucide-react';

export default function ENewspaperModal({ onClose }) {
  return (
    <div style={{
      position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
      background: 'rgba(5, 5, 8, 0.85)', backdropFilter: 'blur(10px)',
      zIndex: 10000, display: 'flex', alignItems: 'center', justifyContent: 'center'
    }}>
      <div style={{
        maxWidth: 640, width: '90%', background: '#ffffff',
        color: '#0f172a', borderRadius: 16, border: '1px solid #e2e8f0',
        padding: '28px 32px', boxShadow: '0 25px 60px rgba(0,0,0,0.3)',
        position: 'relative', fontFamily: 'sans-serif'
      }}>
        {/* Close Button */}
        <button
          onClick={onClose}
          style={{
            position: 'absolute', top: 20, right: 24,
            background: '#f8fafc', border: '1px solid #e2e8f0',
            borderRadius: '50%', width: 32, height: 32, cursor: 'pointer',
            display: 'flex', alignItems: 'center', justifyContent: 'center'
          }}
          title="Close Modal"
        >
          <X size={16} style={{ color: '#64748b' }} />
        </button>

        {/* Top Header Badge */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14 }}>
          <span style={{
            fontSize: '0.68rem', padding: '4px 12px', textTransform: 'uppercase',
            letterSpacing: '0.08em', display: 'inline-flex', alignItems: 'center', gap: 5,
            background: 'rgba(59, 130, 246, 0.08)', color: '#3b82f6',
            border: '1px solid rgba(59, 130, 246, 0.25)', borderRadius: 6, fontWeight: 700
          }}>
            <Sparkles size={13} style={{ color: '#3b82f6' }} /> FUTURE ROADMAP & CONCEPT PREVIEW
          </span>
        </div>

        {/* Main Title & Description */}
        <h2 style={{
          fontFamily: "'Playfair Display', Georgia, serif", fontSize: '1.85rem',
          fontWeight: 800, color: '#0f172a', margin: '0 0 8px 0', lineHeight: 1.2
        }}>
          IRIS Digital Print Edition
        </h2>
        <p style={{ color: '#475569', fontSize: '0.88rem', lineHeight: 1.55, marginBottom: 20 }}>
          The IRIS eNewspaper is a digital print replica currently under active architectural design for future release.
        </p>

        {/* Minimalist Divider Line */}
        <div style={{ height: 1, background: '#e2e8f0', marginBottom: 22 }} />

        {/* 2x2 Feature Grid */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14, marginBottom: 24 }}>
          <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 10, padding: 16 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#0f172a', fontWeight: 700, fontSize: '0.88rem', marginBottom: 4 }}>
              <Newspaper size={16} style={{ color: '#3b82f6' }} /> Daily Broadsheet Layout
            </div>
            <p style={{ fontSize: '0.78rem', color: '#475569', margin: 0, lineHeight: 1.5 }}>
              AI-generated multi-column print broadsheet combining top global wire stories into printable PDF format.
            </p>
          </div>

          <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 10, padding: 16 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#0f172a', fontWeight: 700, fontSize: '0.88rem', marginBottom: 4 }}>
              <Printer size={16} style={{ color: '#10b981' }} /> High-Res PDF Export
            </div>
            <p style={{ fontSize: '0.78rem', color: '#475569', margin: 0, lineHeight: 1.5 }}>
              Download publication-ready broadsheet pages formatted for offline reading and tablet e-readers.
            </p>
          </div>

          <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 10, padding: 16 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#0f172a', fontWeight: 700, fontSize: '0.88rem', marginBottom: 4 }}>
              <Layers size={16} style={{ color: '#a855f7' }} /> Topic-Specific Editions
            </div>
            <p style={{ fontSize: '0.78rem', color: '#475569', margin: 0, lineHeight: 1.5 }}>
              Personalized morning editions filtered specifically by your chosen industry categories and regions.
            </p>
          </div>

          <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 10, padding: 16 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#0f172a', fontWeight: 700, fontSize: '0.88rem', marginBottom: 4 }}>
              <Calendar size={16} style={{ color: '#14b8a6' }} /> Scheduled Morning Delivery
            </div>
            <p style={{ fontSize: '0.78rem', color: '#475569', margin: 0, lineHeight: 1.5 }}>
              Automated daily delivery straight to your registered email every morning at 06:00 AM.
            </p>
          </div>
        </div>

        {/* Footer Action Button */}
        <div style={{ display: 'flex', justifyContent: 'flex-end', paddingTop: 16, borderTop: '1px solid #e2e8f0' }}>
          <button
            onClick={onClose}
            style={{
              background: '#3b82f6', color: '#ffffff', border: 'none',
              fontWeight: 700, fontSize: '0.82rem', padding: '9px 24px',
              borderRadius: 8, cursor: 'pointer', boxShadow: '0 2px 10px rgba(59, 130, 246, 0.3)'
            }}
          >
            Got It (Close Preview)
          </button>
        </div>
      </div>
    </div>
  );
}
