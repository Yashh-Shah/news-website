import React from 'react';
import { AlertTriangle, Trash2, ShieldAlert, X } from 'lucide-react';

export default function ConfirmationModal({
  isOpen,
  title = "Confirm Action",
  message = "Are you sure you want to proceed?",
  confirmText = "Confirm",
  confirmVariant = "danger",
  onConfirm,
  onCancel
}) {
  if (!isOpen) return null;

  const isDanger = confirmVariant === "danger";

  return (
    <div className="modal-overlay" style={{ background: 'rgba(5, 5, 8, 0.82)', backdropFilter: 'blur(10px)', zIndex: 10000, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div className="modal-content" style={{
        maxWidth: 440, width: '90%', background: 'var(--bg-surface)',
        color: 'var(--text)', borderRadius: 14, border: '1px solid var(--border)',
        padding: '24px 28px', boxShadow: '0 20px 50px rgba(0,0,0,0.4)',
        position: 'relative'
      }}>
        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 14 }}>
          <div style={{
            width: 38, height: 38, borderRadius: '50%',
            background: isDanger ? 'rgba(239, 68, 68, 0.12)' : 'rgba(59, 130, 246, 0.12)',
            display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0
          }}>
            {isDanger ? (
              <AlertTriangle size={20} style={{ color: '#ef4444' }} />
            ) : (
              <ShieldAlert size={20} style={{ color: '#3b82f6' }} />
            )}
          </div>
          <div>
            <h3 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 800, color: 'var(--text)', fontFamily: 'serif' }}>
              {title}
            </h3>
          </div>
          <button
            onClick={onCancel}
            className="btn-icon"
            style={{ position: 'absolute', top: 16, right: 16, background: 'transparent', border: 'none', color: 'var(--text-tertiary)', cursor: 'pointer' }}
          >
            <X size={16} />
          </button>
        </div>

        {/* Message */}
        <p style={{ margin: '0 0 24px 0', fontSize: '0.85rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
          {message}
        </p>

        {/* Actions */}
        <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
          <button
            type="button"
            className="btn btn-ghost"
            onClick={onCancel}
            style={{ fontSize: '0.8rem', padding: '8px 16px' }}
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            style={{
              background: isDanger ? '#ef4444' : '#3b82f6',
              color: '#ffffff',
              border: 'none',
              borderRadius: 8,
              padding: '8px 18px',
              fontSize: '0.8rem',
              fontWeight: 700,
              cursor: 'pointer',
              boxShadow: isDanger ? '0 2px 10px rgba(239, 68, 68, 0.3)' : '0 2px 10px rgba(59, 130, 246, 0.3)'
            }}
          >
            {confirmText}
          </button>
        </div>
      </div>
    </div>
  );
}
