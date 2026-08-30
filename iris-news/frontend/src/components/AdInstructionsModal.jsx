import React from 'react';
import { X, Megaphone, Layers, Ban, CreditCard, FileText } from 'lucide-react';

export default function AdInstructionsModal({ onClose }) {
  return (
    <div className="modal-overlay" style={{ background: 'rgba(5, 5, 8, 0.82)', backdropFilter: 'blur(10px)', zIndex: 10000, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div className="modal-content" style={{
        maxWidth: 640, width: '92%', background: 'var(--bg-surface)',
        color: 'var(--text)', borderRadius: 14, border: '1px solid var(--border)',
        padding: '28px 32px', boxShadow: '0 20px 50px rgba(0,0,0,0.4)',
        position: 'relative'
      }}>
        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20, borderBottom: '1px solid var(--border)', paddingBottom: 16 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{ width: 38, height: 38, borderRadius: 10, background: 'rgba(59, 130, 246, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <FileText size={20} style={{ color: '#3b82f6' }} />
            </div>
            <div>
              <h2 style={{ fontFamily: "'Playfair Display', Georgia, serif", fontSize: '1.4rem', margin: 0, fontWeight: 800, color: 'var(--text)' }}>
                IRIS Advertising Guidelines
              </h2>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)' }}>Publication standards, safety policies, and approval workflow</div>
            </div>
          </div>
          <button onClick={onClose} className="btn-icon" style={{ background: 'var(--bg)', border: '1px solid var(--border)', borderRadius: '50%', width: 32, height: 32, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <X size={16} style={{ color: 'var(--text-secondary)' }} />
          </button>
        </div>

        {/* Guidelines List */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14, fontSize: '0.85rem', lineHeight: 1.6 }}>
          
          <div style={{ background: 'var(--bg)', padding: 14, borderRadius: 10, border: '1px solid var(--border)', display: 'flex', gap: 12 }}>
            <Megaphone size={20} style={{ color: '#3b82f6', flexShrink: 0, marginTop: 2 }} />
            <div>
              <div style={{ fontWeight: 700, color: 'var(--text)', marginBottom: 2 }}>1. Simple Campaign Submission</div>
              <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.8rem', lineHeight: 1.45 }}>
                Provide your campaign title, sponsor name, and tagline. Every submission is scanned by automated safety filters before being sent to the editorial team.
              </p>
            </div>
          </div>

          <div style={{ background: 'var(--bg)', padding: 14, borderRadius: 10, border: '1px solid var(--border)', display: 'flex', gap: 12 }}>
            <Layers size={20} style={{ color: '#a855f7', flexShrink: 0, marginTop: 2 }} />
            <div>
              <div style={{ fontWeight: 700, color: 'var(--text)', marginBottom: 2 }}>2. Premium Front-Page Placement</div>
              <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.8rem', lineHeight: 1.45 }}>
                Approved advertisements appear prominently on the right-side sponsored widget across the main news feed and broadsheet sections.
              </p>
            </div>
          </div>

          <div style={{ background: 'var(--bg)', padding: 14, borderRadius: 10, border: '1px solid var(--border)', display: 'flex', gap: 12 }}>
            <Ban size={20} style={{ color: '#ef4444', flexShrink: 0, marginTop: 2 }} />
            <div>
              <div style={{ fontWeight: 700, color: '#ef4444', marginBottom: 2 }}>3. Prohibited Content & Policy</div>
              <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.8rem', lineHeight: 1.45 }}>
                Online gambling, betting apps, adult content, spam, and misleading promotional URLs are strictly prohibited and will be automatically rejected.
              </p>
            </div>
          </div>

          <div style={{ background: 'var(--bg)', padding: 14, borderRadius: 10, border: '1px solid var(--border)', display: 'flex', gap: 12 }}>
            <CreditCard size={20} style={{ color: '#10b981', flexShrink: 0, marginTop: 2 }} />
            <div>
              <div style={{ fontWeight: 700, color: '#10b981', marginBottom: 2 }}>4. Editorial Pricing & Activation</div>
              <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.8rem', lineHeight: 1.45 }}>
                After editorial review, the admin sets a custom campaign fee. Once paid under "My Advertisements", your ad is activated and begins serving live.
              </p>
            </div>
          </div>

        </div>

        {/* Footer */}
        <div style={{ textAlign: 'right', marginTop: 20, paddingTop: 14, borderTop: '1px solid var(--border)' }}>
          <button
            onClick={onClose}
            style={{
              background: '#3b82f6', color: '#ffffff', border: 'none',
              fontWeight: 700, fontSize: '0.82rem', padding: '8px 22px',
              borderRadius: 8, cursor: 'pointer', boxShadow: '0 2px 10px rgba(59, 130, 246, 0.25)'
            }}
          >
            Understood & Close
          </button>
        </div>
      </div>
    </div>
  );
}
