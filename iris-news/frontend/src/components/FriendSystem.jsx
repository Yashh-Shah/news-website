import React, { useState, useEffect, useRef } from 'react';
import { Users, UserPlus, UserCheck, UserX, Search, Clock, Check, X, Loader } from 'lucide-react';

const timeAgo = (dateStr) => {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
};

const AVATAR_COLORS = ['#4f7df9','#34a853','#f5a623','#e34850','#8b5cf6','#06b6d4'];
const getColor = (n) => AVATAR_COLORS[(n||'U').charCodeAt(0) % AVATAR_COLORS.length];

export default function FriendSystem({ djangoUrl, user }) {
  const [tab, setTab] = useState('friends'); // 'friends', 'requests', 'discover'
  const [friends, setFriends] = useState([]);
  const [requests, setRequests] = useState({ received: [], sent: [] });
  const [people, setPeople] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState({});
  const debounceRef = useRef(null);

  const authHeaders = () => ({
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${user.access || user.token}`
  });

  useEffect(() => {
    if (tab === 'friends') fetchFriends();
    else if (tab === 'requests') fetchRequests();
    else if (tab === 'discover') fetchPeople();
  }, [tab]);

  useEffect(() => {
    if (tab !== 'discover') return;
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => fetchPeople(searchQuery), 300);
    return () => clearTimeout(debounceRef.current);
  }, [searchQuery]);

  const fetchFriends = async () => {
    setLoading(true);
    try {
      const res = await fetch(`${djangoUrl}/friends/`, { headers: authHeaders() });
      setFriends(await res.json());
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  };

  const fetchRequests = async () => {
    setLoading(true);
    try {
      const res = await fetch(`${djangoUrl}/friends/requests/`, { headers: authHeaders() });
      setRequests(await res.json());
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  };

  const fetchPeople = async (search = '') => {
    setLoading(true);
    try {
      const res = await fetch(`${djangoUrl}/people/?search=${encodeURIComponent(search)}`, { headers: authHeaders() });
      setPeople(await res.json());
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  };

  const sendRequest = async (userId) => {
    setActionLoading(prev => ({ ...prev, [`send_${userId}`]: true }));
    try {
      await fetch(`${djangoUrl}/friends/request/`, {
        method: 'POST', headers: authHeaders(), body: JSON.stringify({ to_user_id: userId })
      });
      fetchPeople(searchQuery);
      fetchRequests();
    } catch (e) { console.error(e); }
    finally { setActionLoading(prev => ({ ...prev, [`send_${userId}`]: false })); }
  };

  const respondRequest = async (requestId, action) => {
    setActionLoading(prev => ({ ...prev, [`resp_${requestId}`]: true }));
    try {
      await fetch(`${djangoUrl}/friends/respond/`, {
        method: 'POST', headers: authHeaders(), body: JSON.stringify({ request_id: requestId, action })
      });
      fetchRequests();
      fetchFriends();
    } catch (e) { console.error(e); }
    finally { setActionLoading(prev => ({ ...prev, [`resp_${requestId}`]: false })); }
  };

  const handleUnfriend = async (userId) => {
    if (!confirm('Are you sure you want to remove this connection?')) return;
    setActionLoading(prev => ({ ...prev, [`unfriend_${userId}`]: true }));
    try {
      await fetch(`${djangoUrl}/friends/${userId}/`, { method: 'DELETE', headers: authHeaders() });
      fetchFriends();
    } catch (e) { console.error(e); }
    finally { setActionLoading(prev => ({ ...prev, [`unfriend_${userId}`]: false })); }
  };

  const receivedCount = requests.received?.length || 0;

  return (
    <div className="fade-in" style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* Sub Tabs */}
      <div className="tab-bar">
        <button 
          className={`tab-item ${tab === 'friends' ? 'active' : ''}`}
          onClick={() => setTab('friends')}
        >
          My Connections ({friends.length})
        </button>
        <button 
          className={`tab-item ${tab === 'requests' ? 'active' : ''}`}
          onClick={() => setTab('requests')}
        >
          Requests {receivedCount > 0 && `(${receivedCount})`}
        </button>
        <button 
          className={`tab-item ${tab === 'discover' ? 'active' : ''}`}
          onClick={() => setTab('discover')}
        >
          Discover Connections
        </button>
      </div>

      {/* ====== MY CONNECTIONS ====== */}
      {tab === 'friends' && (
        <div>
          {loading ? (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 16 }}>
              {[1, 2, 3].map(i => (
                <div key={i} className="surface-flat" style={{ padding: 16 }}>
                  <div className="skeleton-avatar" style={{ marginBottom: 12 }} />
                  <div className="skeleton-title" style={{ width: '40%' }} />
                </div>
              ))}
            </div>
          ) : friends.length === 0 ? (
            <div className="empty-state">
              <Users size={36} className="empty-state-icon" />
              <h3>No connections yet</h3>
              <p>Search and connect with other readers to share stories and commentary.</p>
              <button className="btn btn-primary" onClick={() => setTab('discover')} style={{ marginTop: 12, fontSize: 13 }}>
                Find Connections
              </button>
            </div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 16 }}>
              {friends.map(f => (
                <div key={f.user_id} className="friend-card">
                  <div className="avatar" style={{ background: getColor(f.username) }}>
                    {f.initial}
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontWeight: 600, fontSize: 14 }}>{f.username}</div>
                    <div style={{ fontSize: 11, color: 'var(--text-tertiary)', display: 'flex', alignItems: 'center', gap: 4 }}>
                      <Clock size={10} /> Connected {timeAgo(f.since)}
                    </div>
                  </div>
                  <button
                    onClick={() => handleUnfriend(f.user_id)}
                    disabled={actionLoading[`unfriend_${f.user_id}`]}
                    className="btn btn-ghost"
                    style={{ padding: '6px 10px', fontSize: 12, color: 'var(--error)' }}
                  >
                    Disconnect
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ====== REQUESTS ====== */}
      {tab === 'requests' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
          <div>
            <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 12 }}>Received Requests ({receivedCount})</h3>
            {loading ? (
              <div className="skeleton-block" style={{ height: 60 }} />
            ) : requests.received?.length === 0 ? (
              <div className="surface" style={{ padding: 20, textAlign: 'center', color: 'var(--text-tertiary)', fontSize: 13 }}>
                No pending connection requests.
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {requests.received.map(r => (
                  <div key={r.id} className="friend-card">
                    <div className="avatar" style={{ background: getColor(r.from_user) }}>
                      {r.initial}
                    </div>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontWeight: 600, fontSize: 14 }}>{r.from_user}</div>
                      <div style={{ fontSize: 11, color: 'var(--text-tertiary)' }}>{timeAgo(r.created_at)}</div>
                    </div>
                    <div style={{ display: 'flex', gap: 8 }}>
                      <button
                        onClick={() => respondRequest(r.id, 'accept')}
                        disabled={actionLoading[`resp_${r.id}`]}
                        className="btn btn-secondary"
                        style={{ padding: '6px 12px', fontSize: 12 }}
                      >
                        Accept
                      </button>
                      <button
                        onClick={() => respondRequest(r.id, 'decline')}
                        disabled={actionLoading[`resp_${r.id}`]}
                        className="btn btn-ghost"
                        style={{ padding: '6px 12px', fontSize: 12 }}
                      >
                        Decline
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div>
            <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 12 }}>Sent Requests</h3>
            {requests.sent?.length === 0 ? (
              <div className="surface" style={{ padding: 20, textAlign: 'center', color: 'var(--text-tertiary)', fontSize: 13 }}>
                No active sent requests.
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {requests.sent.map(s => (
                  <div key={s.id} className="friend-card">
                    <div className="avatar" style={{ background: getColor(s.to_user) }}>
                      {s.to_user[0].toUpperCase()}
                    </div>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontWeight: 600, fontSize: 14 }}>{s.to_user}</div>
                    </div>
                    <span style={{ fontSize: 12, color: 'var(--warning)', background: 'var(--warning-muted)', padding: '4px 10px', borderRadius: 'var(--radius-sm)', fontWeight: 600 }}>
                      Pending
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ====== DISCOVER ====== */}
      {tab === 'discover' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <form onSubmit={e => e.preventDefault()} className="search-bar" style={{ maxWidth: 400 }}>
            <Search size={14} style={{ color: 'var(--text-tertiary)' }} />
            <input
              placeholder="Search readers by username..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
            />
          </form>

          {loading ? (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 16 }}>
              {[1, 2, 3].map(i => (
                <div key={i} className="surface-flat" style={{ padding: 16 }}>
                  <div className="skeleton-avatar" style={{ marginBottom: 12 }} />
                  <div className="skeleton-title" style={{ width: '45%' }} />
                </div>
              ))}
            </div>
          ) : people.length === 0 ? (
            <div className="surface" style={{ padding: 40, textAlign: 'center', color: 'var(--text-tertiary)', fontSize: 13 }}>
              {searchQuery ? `No users found matching "${searchQuery}"` : 'No other readers registered yet.'}
            </div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 16 }}>
              {people.map(p => (
                <div key={p.user_id} className="friend-card">
                  <div className="avatar" style={{ background: getColor(p.username) }}>
                    {p.initial}
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontWeight: 600, fontSize: 14 }}>{p.username}</div>
                    <div style={{ fontSize: 11, color: 'var(--text-tertiary)' }}>
                      Joined {timeAgo(p.date_joined)}
                    </div>
                  </div>
                  {p.relationship === 'friends' ? (
                    <span style={{ fontSize: 12, color: 'var(--success)', background: 'var(--success-muted)', padding: '4px 10px', borderRadius: 'var(--radius-sm)', fontWeight: 600 }}>
                      Connected
                    </span>
                  ) : p.relationship === 'pending_sent' ? (
                    <span style={{ fontSize: 12, color: 'var(--warning)', background: 'var(--warning-muted)', padding: '4px 10px', borderRadius: 'var(--radius-sm)', fontWeight: 600 }}>
                      Sent
                    </span>
                  ) : p.relationship === 'pending_received' ? (
                    <button
                      onClick={() => { setTab('requests'); }}
                      className="btn btn-secondary"
                      style={{ padding: '6px 12px', fontSize: 12 }}
                    >
                      Respond
                    </button>
                  ) : (
                    <button
                      onClick={() => sendRequest(p.user_id)}
                      disabled={actionLoading[`send_${p.user_id}`]}
                      className="btn btn-primary"
                      style={{ padding: '6px 12px', fontSize: 12 }}
                    >
                      {actionLoading[`send_${p.user_id}`] ? (
                        <Loader size={12} className="spin-slow" />
                      ) : (
                        'Connect'
                      )}
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
