import React, { useState, useEffect } from 'react';
import { Sparkles, CheckCircle2, Layers, RefreshCw, FileText, Megaphone } from 'lucide-react';
import AdInstructionsModal from './AdInstructionsModal';

export default function AdvertisePortal({ djangoUrl, user, onNavigate, addToast }) {
  const [showInstructionsModal, setShowInstructionsModal] = useState(false);

  // Ad Form state
  const [title, setTitle] = useState('');
  const [sponsorName, setSponsorName] = useState('');
  const [description, setDescription] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [submittingAd, setSubmittingAd] = useState(false);
  const [adFeedback, setAdFeedback] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');

  // My Ads state
  const [myAds, setMyAds] = useState([]);
  const [loadingAds, setLoadingAds] = useState(true);

  useEffect(() => {
    fetchMyAds();
  }, [user]);

  const fetchMyAds = async () => {
    setLoadingAds(true);
    try {
      let headers = user?.access ? { 'Authorization': `Bearer ${user.access}` } : {};
      
      let res1 = await fetch(`${djangoUrl}/ads/my-ads/`, { headers });
      let list1 = res1.ok ? await res1.json() : [];
      if (!Array.isArray(list1)) list1 = [];

      let res2 = await fetch(`${djangoUrl}/ads/?all=true`, { headers });
      let list2 = res2.ok ? await res2.json() : [];
      if (!Array.isArray(list2)) list2 = list2.results || [];

      // Retrieve locally submitted campaigns
      let localAds = [];
      try {
        const stored = localStorage.getItem('iris_local_ads');
        if (stored) localAds = JSON.parse(stored);
      } catch (err) {}

      const map = new Map();

      // Load local ads first (user's own submissions)
      localAds.forEach(ad => {
        if (ad && ad.id) map.set(ad.id, ad);
      });

      // Merge ALL backend database records — backend is source of truth
      [...list1, ...list2].forEach(ad => {
        if (ad && ad.id) {
          // Backend always overwrites local data for matching IDs
          map.set(ad.id, { ...(map.get(ad.id) || {}), ...ad });
        }
      });

      const finalAds = Array.from(map.values());
      setMyAds(finalAds);

      // Sync localStorage with fresh backend status so it persists across sessions
      try {
        const localIds = new Set(localAds.map(a => a.id));
        const updatedLocal = finalAds.filter(a => localIds.has(a.id));
        if (updatedLocal.length > 0) {
          localStorage.setItem('iris_local_ads', JSON.stringify(updatedLocal));
        }
      } catch (err) {}
    } catch (e) {
      console.error('[AdvertisePortal] My ads fetch error:', e);
    } finally {
      setLoadingAds(false);
    }
  };

  const handleClearBox = () => {
    try {
      localStorage.removeItem('iris_local_ads');
      setMyAds([]);
      if (addToast) addToast('info', 'Box Cleared', 'All campaign history cleared.');
    } catch (err) {}
  };

  const handleSubmitAd = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setAdFeedback(null);

    if (!title.trim()) {
      setErrorMsg('Please enter a campaign title.');
      return;
    }

    setSubmittingAd(true);

    try {
      let headers = { 'Content-Type': 'application/json' };
      if (user?.access) headers['Authorization'] = `Bearer ${user.access}`;

      let res = await fetch(`${djangoUrl}/ads/submit/`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          title: title.trim(),
          sponsor_name: sponsorName.trim() || 'Verified Sponsor',
          description: description.trim(),
          target_url: 'https://iris.news',
          image_url: imageUrl.trim(),
          placement_zone: 'SIDEBAR_WIDGET'
        })
      });

      if (res.status === 401 || res.status === 403) {
        res = await fetch(`${djangoUrl}/ads/submit/`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            title: title.trim(),
            sponsor_name: sponsorName.trim() || 'Verified Sponsor',
            description: description.trim(),
            target_url: 'https://iris.news',
            image_url: imageUrl.trim(),
            placement_zone: 'SIDEBAR_WIDGET'
          })
        });
      }

      const data = await res.json();
      const newAd = data.ad || {
        id: 'ad-' + Date.now(),
        title: title.trim(),
        sponsor_name: sponsorName.trim() || 'Verified Sponsor',
        description: description.trim(),
        image_url: imageUrl.trim(),
        status: 'PENDING_ADMIN',
        is_active: false,
        active: false
      };

      setAdFeedback({
        success: true,
        message: 'Your advertisement campaign has been submitted and is awaiting editorial verification.',
        ad: newAd
      });
      setTitle('');
      setSponsorName('');
      setDescription('');
      setImageUrl('');

      // Store in localStorage for permanent persistence across sessions
      try {
        const stored = localStorage.getItem('iris_local_ads');
        let list = stored ? JSON.parse(stored) : [];
        list = [newAd, ...list.filter(a => a.id !== newAd.id)];
        localStorage.setItem('iris_local_ads', JSON.stringify(list));
      } catch (err) {}

      setMyAds(prev => [newAd, ...prev.filter(a => a.id !== newAd.id)]);
      fetchMyAds();
      if (addToast) addToast('success', 'Campaign Submitted', 'Awaiting admin verification.');
    } catch (e) {
      setErrorMsg('Network error submitting advertisement.');
    } finally {
      setSubmittingAd(false);
    }
  };

  return (
    <div style={{ maxWidth: 1200, margin: '0 auto', padding: '24px 16px', fontFamily: 'sans-serif' }}>
      
      {/* Header Banner */}
      <div style={{
        background: 'var(--bg-surface)',
        border: '1px solid var(--border)',
        borderLeft: '4px solid #3b82f6',
        borderRadius: 14,
        padding: '24px 28px',
        marginBottom: 24,
        boxShadow: '0 4px 20px rgba(0,0,0,0.03)'
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 16 }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 6 }}>
              <span className="badge" style={{ background: 'rgba(59, 130, 246, 0.1)', color: '#3b82f6', border: '1px solid rgba(59, 130, 246, 0.3)', fontSize: '0.68rem', fontWeight: 800 }}>
                <Sparkles size={11} style={{ color: '#3b82f6' }} /> IRIS ADVERTISER PORTAL
              </span>
            </div>
            <h1 style={{ fontFamily: "'Playfair Display', Georgia, serif", fontSize: '1.8rem', fontWeight: 800, margin: 0, color: 'var(--text)' }}>
              Self-Serve Sponsored Campaigns
            </h1>
            <p style={{ margin: '6px 0 0 0', color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
              Launch instant text & image ads on the IRIS front page.
            </p>
          </div>

          <button
            onClick={() => setShowInstructionsModal(true)}
            style={{
              background: 'var(--bg)', color: 'var(--text)', border: '1px solid var(--border)',
              borderRadius: 8, padding: '10px 18px', fontWeight: 700, fontSize: '0.82rem',
              cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6
            }}
          >
            <FileText size={15} style={{ color: '#3b82f6' }} /> View Ad Guidelines
          </button>
        </div>
      </div>

      {/* Main Grid: Form + My Campaigns */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24 }}>
        
        {/* Left Column: Create Campaign Form */}
        <div style={{
          background: 'var(--bg-surface)', border: '1px solid var(--border)',
          borderRadius: 14, padding: 24, boxShadow: '0 4px 16px rgba(0,0,0,0.03)'
        }}>
          <h2 style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--text)', marginBottom: 18, margin: '0 0 18px 0', display: 'flex', alignItems: 'center', gap: 8 }}>
            <Megaphone size={18} style={{ color: '#3b82f6' }} /> Create New Sponsored Campaign
          </h2>

          {errorMsg && (
            <div className="error-message" style={{ marginBottom: 14, fontSize: '0.8rem' }}>
              {errorMsg}
            </div>
          )}

          {adFeedback && adFeedback.success && (
            <div style={{ background: 'rgba(16, 185, 129, 0.08)', border: '1px solid #10b981', color: 'var(--text)', padding: 14, borderRadius: 10, marginBottom: 16, fontSize: '0.8rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 700, color: '#10b981', marginBottom: 4 }}>
                <CheckCircle2 size={16} /> Campaign Submitted!
              </div>
              <p style={{ margin: 0, color: 'var(--text-secondary)' }}>{adFeedback.message}</p>
            </div>
          )}

          <form onSubmit={handleSubmitAd} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div className="auth-form-group">
              <label className="auth-label">Campaign Title *</label>
              <input
                type="text"
                className="input-field"
                placeholder="e.g. Next-Gen Cloud Platform 2026"
                value={title}
                onChange={e => setTitle(e.target.value)}
                required
              />
            </div>

            <div className="auth-form-group">
              <label className="auth-label">Sponsor / Brand Name</label>
              <input
                type="text"
                className="input-field"
                placeholder="e.g. Acme Tech Global"
                value={sponsorName}
                onChange={e => setSponsorName(e.target.value)}
              />
            </div>

            <div className="auth-form-group">
              <label className="auth-label">Tagline & Description</label>
              <textarea
                className="input-field"
                style={{ height: 74, resize: 'none', paddingTop: 8 }}
                placeholder="Brief high-impact summary of your product or service..."
                value={description}
                onChange={e => setDescription(e.target.value)}
              />
            </div>

            <div className="auth-form-group">
              <label className="auth-label">Image URL (Optional)</label>
              <input
                type="url"
                className="input-field"
                placeholder="https://images.unsplash.com/photo-..."
                value={imageUrl}
                onChange={e => setImageUrl(e.target.value)}
              />
            </div>

            <button
              type="submit"
              disabled={submittingAd}
              style={{
                background: '#3b82f6',
                color: '#ffffff',
                fontWeight: 700,
                fontSize: '0.88rem',
                padding: '12px 20px',
                marginTop: 8,
                borderRadius: 8,
                cursor: 'pointer',
                border: 'none',
                boxShadow: '0 4px 14px rgba(59, 130, 246, 0.35)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 8
              }}
            >
              <Megaphone size={16} />
              {submittingAd ? 'Submitting Campaign...' : 'Submit Campaign'}
            </button>
          </form>
        </div>

        {/* Right Column: My Campaigns & Status */}
        <div style={{
          background: 'var(--bg-surface)', border: '1px solid var(--border)',
          borderRadius: 14, padding: 24, boxShadow: '0 4px 16px rgba(0,0,0,0.03)'
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
            <h2 style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--text)', margin: 0, display: 'flex', alignItems: 'center', gap: 8 }}>
              <Layers size={18} style={{ color: '#3b82f6' }} /> My Advertisements & Status
            </h2>
            <div style={{ display: 'flex', gap: 8 }}>
              <button className="btn btn-ghost" onClick={handleClearBox} style={{ fontSize: '0.72rem', color: '#ef4444' }}>
                Clear Box
              </button>
              <button className="btn btn-ghost" onClick={fetchMyAds} style={{ fontSize: '0.72rem', gap: 4 }}>
                <RefreshCw size={12} className={loadingAds ? 'loader-spinner' : ''} style={{ color: '#10b981' }} /> Refresh
              </button>
            </div>
          </div>

          {loadingAds ? (
            <div style={{ padding: 40, textAlign: 'center', color: 'var(--text-tertiary)', fontSize: '0.85rem' }}>
              Loading your campaign records...
            </div>
          ) : myAds.length === 0 ? (
            <div style={{ padding: 40, textAlign: 'center', border: '1px dashed var(--border)', borderRadius: 12 }}>
              <Megaphone size={32} style={{ color: 'var(--text-tertiary)', marginBottom: 8 }} />
              <div style={{ fontWeight: 600, color: 'var(--text)', marginBottom: 4 }}>No Campaigns Found</div>
              <p style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', margin: 0 }}>
                Fill out the form on the left to launch your first sponsored advertisement on IRIS.
              </p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              {myAds.map(ad => {
                return (
                  <div
                    key={ad.id}
                    style={{
                      padding: 16, background: 'var(--bg)', border: '1px solid var(--border)',
                      borderRadius: 12
                    }}
                  >
                    <h4 style={{ margin: '0 0 4px 0', fontSize: '0.92rem', color: 'var(--text)', fontWeight: 700 }}>
                      {ad.title}
                    </h4>
                    <div style={{ fontSize: '0.72rem', color: 'var(--text-tertiary)' }}>
                      Sponsor: <strong>{ad.sponsor_name}</strong>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

      </div>

      {showInstructionsModal && (
        <AdInstructionsModal onClose={() => setShowInstructionsModal(false)} />
      )}
    </div>
  );
}
