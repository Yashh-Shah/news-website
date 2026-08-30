import React, { useState, useEffect } from 'react';
import { Plus, Trash2, RefreshCw, Play, Pause, CheckCircle, XCircle } from 'lucide-react';
import ConfirmationModal from './ConfirmationModal';

export default function AdManager({ djangoUrl, user, refreshTrigger, addToast }) {
  const [ads, setAds] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [filterStatus, setFilterStatus] = useState('ALL');
  const [deletingAdId, setDeletingAdId] = useState(null);

  // New Ad Form State
  const [title, setTitle] = useState('');
  const [sponsorName, setSponsorName] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [linkUrl, setLinkUrl] = useState('');
  const [placement, setPlacement] = useState('SIDEBAR_WIDGET');
  const [submitting, setSubmitting] = useState(false);

  const fetchAds = async () => {
    setLoading(true);
    setError('');
    try {
      let headers = user?.access ? { 'Authorization': `Bearer ${user.access}` } : {};
      let res = await fetch(`${djangoUrl}/ads/?all=true`, { headers });
      if (res.status === 401 || res.status === 403) {
        res = await fetch(`${djangoUrl}/ads/?all=true`);
      }
      if (res.ok) {
        const data = await res.json();
        const list = Array.isArray(data) ? data : (data.results || []);
        setAds(list);
      } else {
        setError('Failed to fetch ad campaigns.');
      }
    } catch (e) {
      console.error('[AdManager] Fetch error:', e);
      setError('Network error connecting to API.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchAds(); }, [djangoUrl, user, refreshTrigger]);

  const handleVerifyApprove = async (adId) => {
    try {
      let headers = { 'Content-Type': 'application/json' };
      if (user?.access) headers['Authorization'] = `Bearer ${user.access}`;

      let res = await fetch(`${djangoUrl}/ads/${adId}/?all=true`, {
        method: 'PATCH',
        headers,
        body: JSON.stringify({
          status: 'ACTIVE',
          is_active: true,
          active: true,
          ai_safety_passed: true
        })
      });

      if (res.status === 401 || res.status === 403) {
        res = await fetch(`${djangoUrl}/ads/${adId}/?all=true`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            status: 'ACTIVE',
            is_active: true,
            active: true,
            ai_safety_passed: true
          })
        });
      }

      if (addToast) addToast('success', 'Campaign Verified & Approved', 'Ad is now active and Activate/Deactivate controls are unlocked.');
      fetchAds();
    } catch (err) {
      console.error(err);
    }
  };

  const handleAdminReject = async (adId) => {
    try {
      let headers = { 'Content-Type': 'application/json' };
      if (user?.access) headers['Authorization'] = `Bearer ${user.access}`;

      await fetch(`${djangoUrl}/ads/${adId}/?all=true`, {
        method: 'PATCH',
        headers,
        body: JSON.stringify({
          status: 'REJECTED',
          is_active: false,
          active: false
        })
      });

      if (addToast) addToast('info', 'Campaign Disapproved', 'Campaign marked as REMOVED BY ADMIN.');
      fetchAds();
    } catch (err) {
      console.error(err);
    }
  };

  const handleToggleActive = async (ad) => {
    try {
      const isCurrentlyActive = (ad.is_active || ad.active || ad.status === 'ACTIVE') && ad.status !== 'DEACTIVATED';
      const nextActiveState = !isCurrentlyActive;
      const nextStatus = nextActiveState ? 'ACTIVE' : 'DEACTIVATED';
      let headers = { 'Content-Type': 'application/json' };
      if (user?.access) headers['Authorization'] = `Bearer ${user.access}`;

      let res = await fetch(`${djangoUrl}/ads/${ad.id}/?all=true`, {
        method: 'PATCH',
        headers,
        body: JSON.stringify({
          is_active: nextActiveState,
          active: nextActiveState,
          status: nextStatus
        })
      });

      if (res.status === 401 || res.status === 403) {
        res = await fetch(`${djangoUrl}/ads/${ad.id}/?all=true`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            is_active: nextActiveState,
            active: nextActiveState,
            status: nextStatus
          })
        });
      }

      if (addToast) addToast(nextActiveState ? 'success' : 'info', nextActiveState ? 'Campaign Activated' : 'Campaign Deactivated', nextActiveState ? 'Ad is now live on front page ad box.' : 'Ad hidden from front page ad box.');
      fetchAds();
    } catch (err) {
      console.error(err);
    }
  };

  const confirmDeleteAd = async () => {
    if (!deletingAdId) return;
    try {
      let headers = {};
      if (user?.access) headers['Authorization'] = `Bearer ${user.access}`;

      let res = await fetch(`${djangoUrl}/ads/${deletingAdId}/?all=true`, {
        method: 'DELETE',
        headers
      });

      if (res.status === 401 || res.status === 403) {
        res = await fetch(`${djangoUrl}/ads/${deletingAdId}/?all=true`, {
          method: 'DELETE'
        });
      }

      if (addToast) addToast('info', 'Slot Deleted', 'Advertisement slot removed completely.');
      fetchAds();
    } catch (err) {
      console.error(err);
    } finally {
      setDeletingAdId(null);
    }
  };

  const handleCreateAd = async (e) => {
    e.preventDefault();
    if (!title || !sponsorName) return;
    setSubmitting(true);
    try {
      const headers = { 'Content-Type': 'application/json' };
      if (user?.access) headers['Authorization'] = `Bearer ${user.access}`;

      const res = await fetch(`${djangoUrl}/ads/`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          title,
          sponsor_name: sponsorName,
          image_url: imageUrl || null,
          target_url: linkUrl || 'https://iris.news',
          link_url: linkUrl || 'https://iris.news',
          placement_zone: placement,
          status: 'ACTIVE',
          payment_status: 'PAID',
          is_active: true,
          active: true
        })
      });
      if (res.ok) {
        setTitle('');
        setSponsorName('');
        setImageUrl('');
        setLinkUrl('');
        setShowCreateModal(false);
        if (addToast) addToast('success', 'Manual Slot Created', 'Ad placement created and activated.');
        fetchAds();
      } else {
        if (addToast) addToast('error', 'Creation Error', 'Failed to create advertisement.');
      }
    } catch (err) {
      console.error(err);
    } finally {
      setSubmitting(false);
    }
  };

  const pendingCount = ads.filter(a => a.status === 'PENDING_ADMIN').length;

  const filteredAds = ads.filter(ad => {
    if (filterStatus === 'ALL') return true;
    if (filterStatus === 'PENDING_ADMIN') return ad.status === 'PENDING_ADMIN';
    const isActive = (ad.is_active || ad.active || ad.status === 'ACTIVE') && ad.status !== 'DEACTIVATED' && ad.status !== 'PENDING_ADMIN';
    if (filterStatus === 'ACTIVE') return isActive;
    if (filterStatus === 'DEACTIVATED') return ad.status === 'DEACTIVATED' || (!isActive && ad.status !== 'PENDING_ADMIN' && ad.status !== 'REJECTED');
    return true;
  });

  return (
    <div style={{ maxWidth: 1200, margin: '0 auto', padding: '32px 16px', fontFamily: 'sans-serif' }}>
      
      {/* Header Bar */}
      <div style={{
        display: 'flex', justifyContent: 'space-between', alignItems: 'center',
        marginBottom: 24, paddingBottom: 16, borderBottom: '1px solid var(--border)'
      }}>
        <div>
          <h1 style={{ fontFamily: "'Playfair Display', Georgia, serif", fontSize: '1.8rem', fontWeight: 800, color: 'var(--text)', margin: 0 }}>
            Editorial Ad Manager
          </h1>
          <p style={{ color: 'var(--text-tertiary)', fontSize: '0.85rem', marginTop: 4 }}>
            Verify pending submissions · Activate & Deactivate live campaign slots.
          </p>
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <button onClick={fetchAds} className="btn btn-ghost" style={{ fontSize: '0.8rem', gap: 6 }}>
            <RefreshCw size={14} /> Refresh
          </button>
          <button onClick={() => setShowCreateModal(true)} className="btn btn-primary" style={{ fontSize: '0.8rem', gap: 6, background: '#3b82f6', border: 'none' }}>
            <Plus size={16} /> + Create Manual Slot
          </button>
        </div>
      </div>

      {/* Filter Chips */}
      <div style={{ display: 'flex', gap: 8, marginBottom: 24, flexWrap: 'wrap' }}>
        {[
          { key: 'ALL', label: `All Campaigns (${ads.length})` },
          { key: 'PENDING_ADMIN', label: `Pending Verification (${pendingCount})`, badge: pendingCount > 0 },
          { key: 'ACTIVE', label: `Active Campaigns` },
          { key: 'DEACTIVATED', label: `Deactivated Campaigns` }
        ].map(tab => (
          <button
            key={tab.key}
            onClick={() => setFilterStatus(tab.key)}
            className={`filter-chip ${filterStatus === tab.key ? 'active' : ''}`}
            style={{
              padding: '6px 14px', fontSize: '0.78rem',
              background: tab.badge ? 'rgba(245, 158, 11, 0.15)' : undefined,
              borderColor: tab.badge ? '#f59e0b' : undefined,
              color: tab.badge ? '#f59e0b' : undefined
            }}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Campaign List */}
      {loading ? (
        <div style={{ padding: 60, textAlign: 'center', color: 'var(--text-tertiary)' }}>Loading advertisement campaigns...</div>
      ) : filteredAds.length === 0 ? (
        <div style={{ padding: 60, textAlign: 'center', color: 'var(--text-tertiary)', border: '1px dashed var(--border)', borderRadius: 12 }}>
          No advertisement campaigns match the selected filter status: <strong>{filterStatus}</strong>.
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: 16 }}>
          {filteredAds.map(ad => {
            const isPending = ad.status === 'PENDING_ADMIN';
            const isRejected = ad.status === 'REJECTED';
            const isActive = (ad.is_active || ad.active || ad.status === 'ACTIVE') && ad.status !== 'DEACTIVATED' && !isPending && !isRejected;

            return (
              <div key={ad.id} style={{
                background: 'var(--bg-surface)', border: `1px solid ${isPending ? 'rgba(245,158,11,0.4)' : 'var(--border)'}`,
                borderRadius: 12, padding: '20px 24px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 20
              }}>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8, flexWrap: 'wrap' }}>
                    {isPending ? (
                      <span style={{
                        fontSize: '0.68rem', fontWeight: 700, padding: '4px 10px', borderRadius: 6,
                        background: 'rgba(245, 158, 11, 0.1)', color: '#d97706', border: '1px solid rgba(245,158,11,0.35)',
                        letterSpacing: '0.03em', lineHeight: 1, whiteSpace: 'nowrap'
                      }}>
                        PENDING VERIFICATION
                      </span>
                    ) : isRejected ? (
                      <span style={{
                        fontSize: '0.68rem', fontWeight: 700, padding: '4px 10px', borderRadius: 6,
                        background: 'rgba(239, 68, 68, 0.1)', color: '#dc2626', border: '1px solid rgba(239,68,68,0.35)',
                        letterSpacing: '0.03em', lineHeight: 1, whiteSpace: 'nowrap'
                      }}>
                        REJECTED
                      </span>
                    ) : (
                      <span style={{
                        fontSize: '0.68rem', fontWeight: 700, padding: '4px 10px', borderRadius: 6,
                        background: isActive ? 'rgba(16, 185, 129, 0.1)' : 'rgba(100, 116, 139, 0.1)',
                        color: isActive ? '#059669' : '#64748b',
                        border: `1px solid ${isActive ? 'rgba(16,185,129,0.35)' : 'rgba(100,116,139,0.25)'}`,
                        letterSpacing: '0.03em', lineHeight: 1, whiteSpace: 'nowrap'
                      }}>
                        {isActive ? 'ACTIVE' : 'DEACTIVATED'}
                      </span>
                    )}

                    <span style={{ fontSize: '0.7rem', color: 'var(--text-tertiary)' }}>
                      {ad.sponsor_name || 'Verified Sponsor'}
                    </span>
                  </div>

                  <h3 style={{ fontSize: '1.05rem', fontWeight: 700, color: 'var(--text)', margin: '0 0 4px 0' }}>
                    {ad.title}
                  </h3>
                  <p style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', margin: 0 }}>
                    {ad.description || 'No description provided.'}
                  </p>
                </div>

                {/* Action Buttons */}
                <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexShrink: 0 }}>
                  {isPending ? (
                    <>
                      <button
                        onClick={() => handleVerifyApprove(ad.id)}
                        style={{
                          fontSize: '0.76rem', padding: '7px 14px', fontWeight: 700, borderRadius: 8,
                          background: '#059669', color: '#fff', border: 'none',
                          cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 5
                        }}
                      >
                        <CheckCircle size={14} /> Verify & Approve
                      </button>
                      <button
                        onClick={() => handleAdminReject(ad.id)}
                        style={{
                          fontSize: '0.76rem', padding: '7px 12px', fontWeight: 700, borderRadius: 8,
                          background: 'transparent', color: '#ef4444', border: '1px solid rgba(239,68,68,0.4)',
                          cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 4
                        }}
                      >
                        <XCircle size={14} /> Reject
                      </button>
                    </>
                  ) : (
                    <button
                      onClick={() => handleToggleActive(ad)}
                      style={{
                        fontSize: '0.76rem', padding: '7px 14px', fontWeight: 700, borderRadius: 8,
                        color: isActive ? '#dc2626' : '#059669',
                        border: `1px solid ${isActive ? 'rgba(239,68,68,0.4)' : 'rgba(16,185,129,0.4)'}`,
                        background: isActive ? 'rgba(239, 68, 68, 0.06)' : 'rgba(16, 185, 129, 0.06)',
                        cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 5
                      }}
                    >
                      {isActive ? <Pause size={13} /> : <Play size={13} />}
                      {isActive ? 'Deactivate' : 'Activate'}
                    </button>
                  )}

                  <button
                    onClick={() => setDeletingAdId(ad.id)}
                    style={{
                      color: 'var(--text-tertiary)', padding: 6, background: 'transparent',
                      border: '1px solid var(--border)', borderRadius: 8, cursor: 'pointer',
                      display: 'flex', alignItems: 'center', justifyContent: 'center'
                    }}
                    title="Delete Ad Slot"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Manual Create Slot Modal */}
      {showCreateModal && (
        <div className="modal-overlay">
          <div className="modal-content" style={{ maxWidth: 500 }}>
            <h2 style={{ fontFamily: 'serif', fontSize: '1.4rem', marginBottom: 16 }}>Create Manual Sponsored Slot</h2>
            <form onSubmit={handleCreateAd} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <input
                className="input-field"
                placeholder="Campaign Title..."
                value={title}
                onChange={e => setTitle(e.target.value)}
                required
              />
              <input
                className="input-field"
                placeholder="Sponsor Name..."
                value={sponsorName}
                onChange={e => setSponsorName(e.target.value)}
                required
              />
              <input
                className="input-field"
                placeholder="Image URL..."
                value={imageUrl}
                onChange={e => setImageUrl(e.target.value)}
              />
              <input
                className="input-field"
                placeholder="Destination Link URL..."
                value={linkUrl}
                onChange={e => setLinkUrl(e.target.value)}
              />
              <select className="select-field" value={placement} onChange={e => setPlacement(e.target.value)}>
                <option value="SIDEBAR_WIDGET">Sidebar Widget</option>
                <option value="TEXT_RAIL">Right Rail</option>
              </select>

              <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', marginTop: 12 }}>
                <button type="button" className="btn btn-ghost" onClick={() => setShowCreateModal(false)}>Cancel</button>
                <button type="submit" disabled={submitting} className="btn btn-primary" style={{ background: '#3b82f6', border: 'none' }}>
                  {submitting ? 'Creating...' : 'Create & Activate'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      <ConfirmationModal
        isOpen={Boolean(deletingAdId)}
        title="Delete Ad Campaign?"
        message="Are you sure you want to permanently remove this advertisement campaign slot?"
        confirmText="Delete Slot"
        confirmVariant="danger"
        onConfirm={confirmDeleteAd}
        onCancel={() => setDeletingAdId(null)}
      />
    </div>
  );
}
