import React, { useState, useEffect } from 'react';
import { Laptop, Trash2, RefreshCw, Key, ShieldAlert } from 'lucide-react';

export default function SessionManager({ djangoUrl, userToken }) {
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const fetchSessions = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`${djangoUrl}/sessions/`, {
        headers: {
          'Authorization': `Bearer ${userToken}`,
          'Content-Type': 'application/json'
        }
      });
      if (!res.ok) throw new Error('Failed to retrieve active sessions.');
      const data = await res.json();
      setSessions(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleRevoke = async (sessionId) => {
    if (!confirm('Are you sure you want to log out of that device?')) return;
    
    try {
      const res = await fetch(`${djangoUrl}/sessions/revoke/`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${userToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ session_id: sessionId })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to revoke session.');
      fetchSessions();
    } catch (err) {
      alert(err.message);
    }
  };

  useEffect(() => {
    if (userToken) fetchSessions();
  }, [djangoUrl, userToken]);

  const formatDate = (dateStr) => {
    return new Date(dateStr).toLocaleString(undefined, {
      month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit'
    });
  };

  return (
    <div className="fade-in" style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* Header */}
      <div className="surface" style={{ padding: 20, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h3 style={{ fontSize: 16, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 8 }}>
            <Laptop size={18} style={{ color: 'var(--accent)' }} />
            Active Device Sessions
          </h3>
          <span style={{ fontSize: 12, color: 'var(--text-tertiary)' }}>
            Track and revoke security tokens for other browsers currently logged in.
          </span>
        </div>
        <button onClick={fetchSessions} className="btn btn-outline" style={{ padding: 8 }}>
          <RefreshCw size={14} className={loading ? 'spin-slow' : ''} />
        </button>
      </div>

      {error ? (
        <div className="surface" style={{ padding: 20, textAlign: 'center', color: 'var(--error)' }}>
          <ShieldAlert size={24} style={{ marginBottom: 8 }} />
          <p>{error}</p>
        </div>
      ) : loading ? (
        <div style={{ textAlign: 'center', padding: 40 }}>
          <RefreshCw size={24} className="spin-slow" style={{ color: 'var(--accent)', margin: '0 auto' }} />
          <p style={{ marginTop: 12, color: 'var(--text-secondary)', fontSize: 13 }}>Retrieving active sessions...</p>
        </div>
      ) : (
        /* Sessions List */
        <div className="surface" style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 10 }}>
          {sessions.length === 0 ? (
            <div style={{ padding: 20, textAlign: 'center', color: 'var(--text-tertiary)', fontSize: 13 }}>No active sessions.</div>
          ) : (
            sessions.map((session) => (
              <div 
                key={session.id} 
                className="surface-flat" 
                style={{ 
                  padding: 16, 
                  display: 'flex', 
                  justifyContent: 'space-between', 
                  alignItems: 'center', 
                  border: session.is_current ? '1px solid var(--accent)' : '1px solid var(--border)',
                  flexWrap: 'wrap',
                  gap: 12
                }}
              >
                <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
                  <Laptop size={20} style={{ color: session.is_current ? 'var(--accent)' : 'var(--text-tertiary)' }} />
                  <div>
                    <h4 style={{ fontWeight: 600, fontSize: 14, display: 'flex', alignItems: 'center', gap: 8 }}>
                      {session.device_name}
                      {session.is_current && (
                        <span className="topic-chip active" style={{ fontSize: 10, padding: '2px 6px' }}>
                          THIS DEVICE
                        </span>
                      )}
                    </h4>
                    <div style={{ fontSize: 11, color: 'var(--text-tertiary)', marginTop: 4, display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                      <span>IP: <strong>{session.ip_address}</strong></span>
                      <span>&bull;</span>
                      <span>Login: {formatDate(session.created_at)}</span>
                      <span>&bull;</span>
                      <span>Active: {formatDate(session.last_active)}</span>
                    </div>
                  </div>
                </div>

                {!session.is_current && (
                  <button 
                    onClick={() => handleRevoke(session.id)}
                    className="btn btn-outline" 
                    style={{ padding: '6px 12px', fontSize: 12, color: 'var(--error)', borderColor: 'var(--error-muted)' }}
                  >
                    <Trash2 size={12} /> Revoke
                  </button>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {/* Notice */}
      <div className="surface-flat" style={{ padding: 12, display: 'flex', alignItems: 'center', gap: 8, fontSize: 12, color: 'var(--text-secondary)' }}>
        <Key size={14} style={{ color: 'var(--accent)', flexShrink: 0 }} />
        <span>
          Revoking a session immediately blacklists its token signature on the server.
        </span>
      </div>

    </div>
  );
}
