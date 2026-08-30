import React, { useState, useEffect } from 'react';
import { User, Mail, Palette, BookOpen, Users, Star, FileText, Clock, Check, Save, Loader } from 'lucide-react';

const DJANGO_URL = 'http://127.0.0.1:8000/api';

const COLOR_OPTIONS = ['#4f7df9','#34a853','#f5a623','#e34850','#8b5cf6','#06b6d4','#ec4899','#14b8a6'];
const CATEGORIES = ['Technology', 'Finance', 'Healthcare', 'Science', 'Politics', 'Entertainment', 'Sports', 'Business'];

export default function UserProfile({ user }) {
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editBio, setEditBio] = useState('');
  const [editColor, setEditColor] = useState('#4f7df9');
  const [editCategories, setEditCategories] = useState([]);
  const [saved, setSaved] = useState(false);

  const authHeaders = () => ({
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${user.access || user.token}`
  });

  useEffect(() => { fetchProfile(); }, []);

  const fetchProfile = async () => {
    setLoading(true);
    try {
      const res = await fetch(`${DJANGO_URL}/profile/`, { headers: authHeaders() });
      const data = await res.json();
      setProfile(data);
      setEditBio(data.bio || '');
      setEditColor(data.avatar_color || '#4f7df9');
      setEditCategories(data.preferred_categories || []);
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  };

  const saveProfile = async () => {
    setSaving(true);
    try {
      await fetch(`${DJANGO_URL}/profile/`, {
        method: 'PUT',
        headers: authHeaders(),
        body: JSON.stringify({
          bio: editBio,
          avatar_color: editColor,
          preferred_categories: editCategories,
        })
      });
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
      fetchProfile();
    } catch (e) { console.error(e); }
    finally { setSaving(false); }
  };

  const toggleCategory = (cat) => {
    setEditCategories(prev =>
      prev.includes(cat) ? prev.filter(c => c !== cat) : [...prev, cat]
    );
  };

  if (loading) {
    return (
      <div className="fade-in" style={{ maxWidth: 560, margin: '0 auto' }}>
        <div className="surface" style={{ padding: 24 }}>
          <div style={{ display: 'flex', gap: 16, alignItems: 'center' }}>
            <div className="skeleton-avatar" style={{ width: 64, height: 64 }} />
            <div style={{ flex: 1 }}>
              <div className="skeleton-title" style={{ width: '40%' }} />
              <div className="skeleton-line" style={{ width: '60%' }} />
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="fade-in" style={{ maxWidth: 560, margin: '0 auto' }}>
      <div className="surface" style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 20 }}>
        {/* User Card */}
        <div style={{ display: 'flex', gap: 16, alignItems: 'center' }}>
          <div
            className="avatar"
            style={{
              width: 64, height: 64, fontSize: 24, background: editColor,
              boxShadow: `0 4px 12px ${editColor}20`
            }}
          >
            {(profile?.username || 'U')[0].toUpperCase()}
          </div>
          <div>
            <h2 style={{ fontSize: 18, fontWeight: 700 }}>{profile?.username}</h2>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: 'var(--text-secondary)', fontSize: 13 }}>
              <Mail size={13} /> {profile?.email}
            </div>
            <div style={{ fontSize: 11, color: 'var(--text-tertiary)', marginTop: 4, display: 'flex', alignItems: 'center', gap: 4 }}>
              <Clock size={12} /> Joined {new Date(profile?.date_joined).toLocaleDateString()}
            </div>
          </div>
        </div>

        {/* Stats Grid */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 10 }}>
          {[
            { icon: FileText, label: 'Posts', value: profile?.stats?.posts || 0, color: 'var(--accent)' },
            { icon: Star, label: 'Bookmarks', value: profile?.stats?.bookmarks || 0, color: 'var(--warning)' },
            { icon: Users, label: 'Friends', value: profile?.stats?.friends || 0, color: 'var(--accent)' },
            { icon: BookOpen, label: 'Read', value: profile?.stats?.articles_read || 0, color: 'var(--success)' },
          ].map(stat => (
            <div key={stat.label} className="surface-flat" style={{ textAlign: 'center', padding: '10px 4px' }}>
              <stat.icon size={15} style={{ color: stat.color, marginBottom: 4 }} />
              <div style={{ fontWeight: 700, fontSize: 15 }}>{stat.value}</div>
              <div style={{ fontSize: 11, color: 'var(--text-tertiary)' }}>{stat.label}</div>
            </div>
          ))}
        </div>

        {/* Bio */}
        <div>
          <label className="section-label" style={{ display: 'block', marginBottom: 6 }}>Bio</label>
          <textarea
            className="input-field"
            placeholder="Tell us about yourself..."
            value={editBio}
            onChange={e => setEditBio(e.target.value.slice(0, 160))}
            rows={2}
            style={{ resize: 'none' }}
          />
          <div style={{ fontSize: 11, color: 'var(--text-tertiary)', textAlign: 'right', marginTop: 4 }}>
            {editBio.length}/160
          </div>
        </div>

        {/* Color */}
        <div>
          <label className="section-label" style={{ display: 'block', marginBottom: 8 }}>Avatar Color</label>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {COLOR_OPTIONS.map(c => (
              <button
                key={c}
                onClick={() => setEditColor(c)}
                style={{
                  width: 24, height: 24, borderRadius: 6,
                  border: editColor === c ? '2px solid var(--text-primary)' : '2px solid transparent',
                  background: c, cursor: 'pointer', transition: 'all 150ms ease'
                }}
              />
            ))}
          </div>
        </div>

        {/* Categories */}
        <div>
          <label className="section-label" style={{ display: 'block', marginBottom: 8 }}>Interests</label>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {CATEGORIES.map(cat => {
              const selected = editCategories.includes(cat);
              return (
                <button
                  key={cat}
                  onClick={() => toggleCategory(cat)}
                  className={`topic-chip ${selected ? 'active' : ''}`}
                  style={{ fontSize: 12, padding: '4px 10px' }}
                >
                  {cat}
                </button>
              );
            })}
          </div>
        </div>

        {/* Save */}
        <button
          className="btn btn-primary"
          onClick={saveProfile}
          disabled={saving}
          style={{ justifyContent: 'center', padding: 12 }}
        >
          {saving ? 'Saving...' : saved ? 'Saved!' : 'Save Profile'}
        </button>
      </div>
    </div>
  );
}
