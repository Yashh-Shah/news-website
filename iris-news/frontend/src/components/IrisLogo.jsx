import React from 'react';

export default function IrisLogo({ size = 'medium', onClick }) {
  const isSmall = size === 'small';

  return (
    <div
      onClick={onClick}
      style={{
        display: 'inline-flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        cursor: onClick ? 'pointer' : 'default',
        userSelect: 'none'
      }}
    >
      {/* Side-by-Side Icon & Brand Title */}
      <div style={{ display: 'flex', alignItems: 'center', gap: isSmall ? 6 : 10 }}>
        <svg
          width={isSmall ? "18" : "24"}
          height={isSmall ? "18" : "24"}
          viewBox="0 0 32 32"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          style={{ flexShrink: 0 }}
        >
          <circle cx="16" cy="16" r="14" stroke="#3b82f6" strokeWidth="1.75" strokeOpacity="0.9" />
          <circle cx="16" cy="16" r="7" stroke="#6366f1" strokeWidth="1.25" strokeDasharray="3 2" />
          <circle cx="16" cy="16" r="2.5" fill="#3b82f6" />
        </svg>

        <span
          style={{
            fontFamily: "'Playfair Display', Georgia, serif",
            fontSize: isSmall ? '1.25rem' : '1.75rem',
            fontWeight: 900,
            letterSpacing: '0.22em',
            color: 'var(--text)',
            lineHeight: 1,
            textTransform: 'uppercase'
          }}
        >
          IRIS
        </span>
      </div>

      {!isSmall && (
        <span
          style={{
            fontFamily: 'var(--font-mono)',
            fontSize: '0.56rem',
            fontWeight: 500,
            letterSpacing: '0.2em',
            color: 'var(--text-tertiary)',
            marginTop: 4,
            textTransform: 'uppercase'
          }}
        >
          INTELLIGENCE · RESEARCH · INSIGHT · SYNTHESIS
        </span>
      )}
    </div>
  );
}
