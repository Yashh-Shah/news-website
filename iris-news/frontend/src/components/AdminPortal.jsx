import React, { useState, useEffect } from 'react';
import { ShieldCheck, User, Search, RefreshCw, Mail, Calendar, ShieldAlert } from 'lucide-react';

export default function AdminPortal({ djangoUrl, userToken }) {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState('');

  const fetchUsers = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`${djangoUrl}/users/`, {
        headers: {
          'Authorization': `Bearer ${userToken}`,
          'Content-Type': 'application/json'
        }
      });
      if (!res.ok) {
        if (res.status === 403) throw new Error('Access Denied. Administrator privileges required.');
        throw new Error('Failed to retrieve user list.');
      }
      const data = await res.json();
      setUsers(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (userToken) fetchUsers();
  }, [djangoUrl, userToken]);

  const formatDate = (dateStr) => {
    if (!dateStr) return 'Never';
    return new Date(dateStr).toLocaleString(undefined, {
      month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit'
    });
  };

  const filteredUsers = users.filter(u => 
    u.username.toLowerCase().includes(search.toLowerCase()) || 
    u.email.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="fade-in" style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* Header */}
      <div className="surface" style={{ padding: 20, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h3 style={{ fontSize: 16, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 8 }}>
            <ShieldCheck size={18} style={{ color: 'var(--accent)' }} />
            Admin Portal
          </h3>
          <span style={{ fontSize: 12, color: 'var(--text-tertiary)' }}>
            Monitor sandbox user records and roles.
          </span>
        </div>

        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <form onSubmit={e => e.preventDefault()} className="search-bar" style={{ minWidth: 200, maxWidth: 260 }}>
            <Search size={14} style={{ color: 'var(--text-tertiary)' }} />
            <input 
              placeholder="Search user..." 
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </form>
          <button onClick={fetchUsers} className="btn btn-outline" style={{ padding: 8 }}>
            <RefreshCw size={14} className={loading ? 'spin-slow' : ''} />
          </button>
        </div>
      </div>

      {error ? (
        <div className="surface" style={{ padding: 40, textAlign: 'center', color: 'var(--error)', border: '1px solid var(--error-muted)', background: 'var(--error-muted)' }}>
          <ShieldAlert size={36} style={{ marginBottom: 12, color: 'var(--error)' }} />
          <h4 style={{ color: 'var(--text-primary)', marginBottom: 4 }}>Unauthorized Action</h4>
          <p>{error}</p>
        </div>
      ) : loading ? (
        <div style={{ textAlign: 'center', padding: 40 }}>
          <RefreshCw size={24} className="spin-slow" style={{ color: 'var(--accent)', margin: '0 auto' }} />
          <p style={{ marginTop: 12, color: 'var(--text-secondary)', fontSize: 13 }}>Retrieving server records...</p>
        </div>
      ) : (
        /* User Table */
        <div className="surface" style={{ padding: 16, overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', minWidth: 600 }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--border)', fontSize: 12, color: 'var(--text-tertiary)' }}>
                <th style={{ padding: '8px 12px' }}>Username</th>
                <th style={{ padding: '8px 12px' }}>Email</th>
                <th style={{ padding: '8px 12px', textAlign: 'center' }}>Role / Staff</th>
                <th style={{ padding: '8px 12px' }}>Date Joined</th>
                <th style={{ padding: '8px 12px' }}>Last Logged In</th>
              </tr>
            </thead>
            <tbody>
              {filteredUsers.map((u, idx) => (
                <tr 
                  key={idx} 
                  style={{ borderBottom: '1px solid var(--divider)', fontSize: 13 }}
                >
                  <td style={{ padding: '12px 12px', display: 'flex', alignItems: 'center', gap: 6, fontWeight: 600 }}>
                    <User size={14} style={{ color: 'var(--text-secondary)' }} />
                    {u.username}
                  </td>
                  <td style={{ padding: '12px 12px', color: 'var(--text-secondary)' }}>
                    {u.email ? (
                      <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <Mail size={12} style={{ color: 'var(--text-tertiary)' }} />
                        {u.email}
                      </span>
                    ) : (
                      <span style={{ color: 'var(--text-tertiary)', fontStyle: 'italic' }}>No email provided</span>
                    )}
                  </td>
                  <td style={{ padding: '12px 12px', textAlign: 'center' }}>
                    {u.is_staff ? (
                      <span className="topic-chip active" style={{ fontSize: 11, padding: '3px 8px' }}>
                        Admin
                      </span>
                    ) : (
                      <span style={{ fontSize: 11, padding: '3px 8px', color: 'var(--text-secondary)' }}>
                        Normal User
                      </span>
                    )}
                  </td>
                  <td style={{ padding: '12px 12px', color: 'var(--text-secondary)', fontSize: 12 }}>
                    <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <Calendar size={12} style={{ color: 'var(--text-tertiary)' }} />
                      {formatDate(u.date_joined)}
                    </span>
                  </td>
                  <td style={{ padding: '12px 12px', color: 'var(--text-secondary)', fontSize: 12 }}>
                    {formatDate(u.last_login)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
