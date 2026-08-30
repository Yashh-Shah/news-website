import React, { useState, useEffect, useRef } from 'react';
import { Bell, UserPlus, Heart, MessageCircle, Share2, Settings, Check } from 'lucide-react';

const DJANGO_URL = 'http://127.0.0.1:8000/api';

const NOTIF_ICONS = {
  friend_request: UserPlus,
  post_liked: Heart,
  post_commented: MessageCircle,
  article_shared: Share2,
  system: Settings,
};

const NOTIF_COLORS = {
  friend_request: 'var(--accent)',
  post_liked: 'var(--error)',
  post_commented: 'var(--accent)',
  article_shared: 'var(--success)',
  system: 'var(--warning)',
};

const timeAgo = (dateStr) => {
  const s = Math.floor((Date.now() - new Date(dateStr).getTime()) / 1000);
  if (s < 60) return 'just now';
  if (s < 3600) return Math.floor(s / 60) + 'm';
  if (s < 86400) return Math.floor(s / 3600) + 'h';
  return Math.floor(s / 86400) + 'd';
};

export default function NotificationCenter({ user }) {
  const [open, setOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const ref = useRef(null);

  const authHeaders = () => ({
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${user.access || user.token}`
  });

  useEffect(() => {
    fetchNotifications();
    const interval = setInterval(fetchNotifications, 30000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const fetchNotifications = async () => {
    try {
      const res = await fetch(`${DJANGO_URL}/notifications/`, { headers: authHeaders() });
      if (res.ok) {
        const data = await res.json();
        setNotifications(data.notifications || []);
        setUnreadCount(data.unread_count || 0);
      }
    } catch (e) { /* silently fail */ }
  };

  const markAllRead = async () => {
    try {
      const res = await fetch(`${DJANGO_URL}/notifications/read/`, { method: 'POST', headers: authHeaders() });
      if (res.ok) {
        setNotifications(prev => prev.map(n => ({ ...n, is_read: true })));
        setUnreadCount(0);
      }
    } catch (e) { console.error(e); }
  };

  return (
    <div ref={ref} style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
      <button className="notif-bell" onClick={() => setOpen(!open)}>
        <Bell size={18} style={{ color: open ? 'var(--text-primary)' : 'var(--text-secondary)' }} />
        {unreadCount > 0 && <span className="notif-dot" />}
      </button>

      {open && (
        <div className="dropdown" style={{ width: 320, maxHeight: 380, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
          {/* Header */}
          <div style={{ padding: '10px 14px', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'var(--bg-raised)' }}>
            <span style={{ fontWeight: 600, fontSize: 13 }}>Notifications</span>
            {unreadCount > 0 && (
              <button
                onClick={markAllRead}
                style={{
                  background: 'none', border: 'none', cursor: 'pointer',
                  color: 'var(--accent)', fontSize: 11, fontWeight: 600
                }}
              >
                Mark all read
              </button>
            )}
          </div>

          {/* Body */}
          <div style={{ flex: 1, overflowY: 'auto' }}>
            {notifications.length === 0 ? (
              <div style={{ padding: 40, textAlign: 'center', color: 'var(--text-tertiary)', fontSize: 13 }}>
                No notifications
              </div>
            ) : (
              notifications.map(n => {
                const Icon = NOTIF_ICONS[n.type] || Bell;
                const color = NOTIF_COLORS[n.type] || 'var(--accent)';
                return (
                  <div
                    key={n.id}
                    style={{
                      padding: '10px 14px',
                      display: 'flex',
                      gap: 10,
                      alignItems: 'flex-start',
                      borderBottom: '1px solid var(--divider)',
                      background: !n.is_read ? 'var(--accent-muted)' : 'transparent',
                      transition: 'all 150ms ease'
                    }}
                  >
                    <div style={{
                      width: 28, height: 28, borderRadius: 6,
                      background: 'var(--surface-hover)', display: 'flex', alignItems: 'center', justifyContent: 'center',
                      flexShrink: 0, marginTop: 2
                    }}>
                      <Icon size={13} style={{ color }} />
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: 12, fontWeight: !n.is_read ? 600 : 400, color: 'var(--text-primary)', lineHeight: 1.4 }}>
                        {n.title}
                      </div>
                      {n.message && (
                        <div style={{ fontSize: 11, color: 'var(--text-secondary)', marginTop: 2, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {n.message}
                        </div>
                      )}
                      <div style={{ fontSize: 10, color: 'var(--text-tertiary)', marginTop: 4 }}>
                        {timeAgo(n.created_at)}
                      </div>
                    </div>
                    {!n.is_read && (
                      <span style={{ width: 6, height: 6, borderRadius: '50%', background: 'var(--accent)', flexShrink: 0, marginTop: 12 }} />
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
