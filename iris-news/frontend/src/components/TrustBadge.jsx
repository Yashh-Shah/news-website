import React, { useState } from 'react';
import { ShieldCheck, AlertTriangle, HelpCircle } from 'lucide-react';

export default function TrustBadge({ signal, reason, compact = false }) {
  const [showTooltip, setShowTooltip] = useState(false);

  let icon = <HelpCircle size={compact ? 11 : 13} style={{ color: '#ca8a04' }} />;
  let label = 'UNVERIFIED SOURCE';
  let badgeStyle = {
    background: 'rgba(234, 179, 8, 0.12)', color: '#ca8a04', border: '1px solid rgba(234, 179, 8, 0.3)'
  };

  if (signal === 'trusted') {
    icon = <ShieldCheck size={compact ? 11 : 13} style={{ color: '#16a34a' }} />;
    label = 'VERIFIED';
    badgeStyle = {
      background: 'rgba(34, 197, 94, 0.12)', color: '#16a34a', border: '1px solid rgba(34, 197, 94, 0.3)'
    };
  } else if (signal === 'use_caution') {
    icon = <AlertTriangle size={compact ? 11 : 13} style={{ color: '#dc2626' }} />;
    label = 'USE CAUTION';
    badgeStyle = {
      background: 'rgba(239, 68, 68, 0.12)', color: '#dc2626', border: '1px solid rgba(239, 68, 68, 0.3)'
    };
  } else if (signal === 'unverified_source') {
    icon = <HelpCircle size={compact ? 11 : 13} style={{ color: '#ca8a04' }} />;
    label = 'UNVERIFIED SOURCE';
    badgeStyle = {
      background: 'rgba(234, 179, 8, 0.12)', color: '#ca8a04', border: '1px solid rgba(234, 179, 8, 0.3)'
    };
  }

  return (
    <div
      style={{ position: 'relative', display: 'inline-flex', alignItems: 'center' }}
      onMouseEnter={() => setShowTooltip(true)}
      onMouseLeave={() => setShowTooltip(false)}
    >
      <span style={{
        display: 'inline-flex', alignItems: 'center', gap: 4, cursor: 'pointer',
        padding: '2px 8px', borderRadius: 4, fontSize: '0.62rem', fontWeight: 700, letterSpacing: '0.04em',
        ...badgeStyle
      }}>
        {icon}
        <span>{label}</span>
      </span>

      {showTooltip && reason && (
        <div style={{
          position: 'absolute',
          bottom: '100%',
          left: '50%',
          transform: 'translateX(-50%)',
          marginBottom: 6,
          padding: '6px 10px',
          background: 'var(--bg-surface)',
          border: '1px solid var(--border)',
          borderRadius: 'var(--radius)',
          fontSize: '0.7rem',
          fontFamily: 'var(--font-mono)',
          color: 'var(--text-secondary)',
          whiteSpace: 'normal',
          width: 220,
          zIndex: 300,
          boxShadow: '0 4px 12px rgba(0,0,0,0.3)',
          lineHeight: 1.4
        }}>
          <strong style={{ color: 'var(--text)', display: 'block', marginBottom: 2 }}>Trust Analysis</strong>
          {reason}
        </div>
      )}
    </div>
  );
}
