import React, { useState, useEffect } from 'react';
import { Plus, Trash2, CheckCircle, XCircle, RefreshCw, Loader2, ExternalLink, AlertTriangle, ShieldCheck, ShieldAlert, Shield } from 'lucide-react';
import TrustBadge from './TrustBadge';

export default function SourceManager({ djangoUrl, nodeUrl, refreshTrigger, onRefresh }) {
  const [sources, setSources] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Form State
  const [name, setName] = useState('');
  const [url, setUrl] = useState('');
  const [category, setCategory] = useState('Technology');
  const [credibilityTier, setCredibilityTier] = useState('unverified');
  const [showAddForm, setShowAddForm] = useState(false);

  // Sync controls
  const [syncing, setSyncing] = useState(false);
  const [syncResult, setSyncResult] = useState(null);
  const [nodeStatus, setNodeStatus] = useState('offline');
  const [djangoStatus, setDjangoStatus] = useState('offline');

  // Background Scrape Job
  const [activeJobId, setActiveJobId] = useState(null);
  const [jobStatus, setJobStatus] = useState('');
  const [jobLogs, setJobLogs] = useState('');

  const checkStatus = async () => {
    try {
      const res = await fetch(`${nodeUrl}/status`);
      setNodeStatus(res.ok ? 'online' : 'offline');
    } catch { setNodeStatus('offline'); }

    try {
      const res = await fetch(`${djangoUrl}/sources/`);
      setDjangoStatus(res.ok ? 'online' : 'offline');
    } catch { setDjangoStatus('offline'); }
  };

  const fetchSources = async () => {
    setLoading(true);
    try {
      const res = await fetch(`${djangoUrl}/sources/`);
      if (!res.ok) throw new Error('Failed to fetch sources');
      setSources(await res.json());
      setError(null);
    } catch (err) {
      setError('Could not connect to backend.');
    } finally { setLoading(false); }
  };

  useEffect(() => { checkStatus(); fetchSources(); }, [djangoUrl, refreshTrigger]);

  // Poll scrape job
  useEffect(() => {
    let intervalId = null;
    if (activeJobId) {
      intervalId = setInterval(async () => {
        try {
          const res = await fetch(`${djangoUrl}/scrape-jobs/${activeJobId}/`);
          if (res.ok) {
            const data = await res.json();
            setJobStatus(data.status);
            setJobLogs(data.logs);
            if (data.status === 'SUCCESS' || data.status === 'FAILED') {
              clearInterval(intervalId);
              setActiveJobId(null);
              if (onRefresh) onRefresh();
              fetchSources();
            }
          }
        } catch (err) { console.error(err); }
      }, 1500);
    }
    return () => { if (intervalId) clearInterval(intervalId); };
  }, [activeJobId, djangoUrl]);

  const handleSync = async () => {
    setSyncing(true);
    setSyncResult(null);
    setJobStatus('');
    setJobLogs('');
    try {
      const res = await fetch(`${nodeUrl}/aggregate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
      });
      const data = await res.json();
      setSyncResult(data);
      if (onRefresh) onRefresh();

      if (res.ok && !data.error) {
        const scrapeRes = await fetch(`${djangoUrl}/scrape/`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' }
        });
        if (scrapeRes.ok) {
          const scrapeData = await scrapeRes.json();
          if (scrapeData.job_id) {
            setActiveJobId(scrapeData.job_id);
            setJobStatus(scrapeData.status || 'PENDING');
            setJobLogs('Ingestion pipeline initiated...\n');
          }
        }
      }
      fetchSources();
    } catch (err) {
      setSyncResult({ error: 'Sync failed. Ensure services are running.' });
    } finally { setSyncing(false); }
  };

  const handleAddSource = async (e) => {
    e.preventDefault();
    if (!name || !url) return;
    try {
      const res = await fetch(`${djangoUrl}/sources/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, url, category, credibility_tier: credibilityTier, active: true })
      });
      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.url ? 'This RSS feed URL already exists.' : 'Failed to add source.');
      }
      setName(''); setUrl(''); setShowAddForm(false);
      fetchSources();
      if (onRefresh) onRefresh();
    } catch (err) { alert(err.message); }
  };

  const updateCredibilityTier = async (source, tier) => {
    try {
      const res = await fetch(`${djangoUrl}/sources/${source.id}/`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ credibility_tier: tier })
      });
      if (!res.ok) throw new Error('Failed to update credibility tier');
      fetchSources();
      if (onRefresh) onRefresh();
    } catch (err) { alert(err.message); }
  };

  const toggleSourceActive = async (source) => {
    try {
      const res = await fetch(`${djangoUrl}/sources/${source.id}/`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ active: !source.active })
      });
      if (!res.ok) throw new Error('Failed to update status');
      fetchSources();
      if (onRefresh) onRefresh();
    } catch (err) { alert(err.message); }
  };

  const handleDeleteSource = async (id) => {
    if (!confirm('Delete this feed source?')) return;
    try {
      const res = await fetch(`${djangoUrl}/sources/${id}/`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Failed to delete');
      fetchSources();
      if (onRefresh) onRefresh();
    } catch (err) { alert(err.message); }
  };

  // --- Trust Ratio Calculations ---
  const getTierKey = (src) => {
    const t = src.credibility_tier;
    if (t === 1 || t === 'verified' || t === '1') return 'verified';
    if (t === 2 || t === 'regional' || t === '2') return 'regional';
    return 'unverified';
  };

  const verifiedCount = sources.filter(s => getTierKey(s) === 'verified').length;
  const regionalCount = sources.filter(s => getTierKey(s) === 'regional').length;
  const unverifiedCount = sources.filter(s => getTierKey(s) === 'unverified').length;
  const total = sources.length || 1;
  const verifiedPct = Math.round((verifiedCount / total) * 100);
  const regionalPct = Math.round((regionalCount / total) * 100);
  const unverifiedPct = 100 - verifiedPct - regionalPct;
  const realNewsPct = verifiedPct + regionalPct;
  const trustScore = Math.round(((verifiedCount * 100 + regionalCount * 60 + unverifiedCount * 20) / total));

  // Sort sources: Tier 1 (safest) → Tier 2 → Tier 3 (most unsafe)
  const tierOrder = { 'verified': 1, '1': 1, 'regional': 2, '2': 2, 'unverified': 3, '3': 3 };
  const sortedSources = [...sources].sort((a, b) => {
    const tA = tierOrder[a.credibility_tier] || tierOrder[getTierKey(a)] || 3;
    const tB = tierOrder[b.credibility_tier] || tierOrder[getTierKey(b)] || 3;
    return tA - tB;
  });

  return (
    <div className="fade-in">
      <div className="content-area">

        {/* ====== MAIN COLUMN ====== */}
        <div className="main-column">
          <div className="section-header">
            <span className="section-title">Feed Sources</span>
            <span className="section-link">{sources.length} registered · Sorted by trust level</span>
          </div>

          {/* Trust Ratio Bar */}
          {sources.length > 0 && (
            <div style={{
              background: 'var(--bg-surface)',
              border: '1px solid var(--border)',
              borderRadius: 14,
              padding: '20px 24px',
              marginBottom: 24,
              boxShadow: '0 4px 16px rgba(0,0,0,0.03)'
            }}>
              {/* Card Header */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <div style={{
                    width: 32, height: 32, borderRadius: 8,
                    background: trustScore >= 70 ? 'rgba(5, 150, 105, 0.12)' : trustScore >= 40 ? 'rgba(217, 119, 6, 0.12)' : 'rgba(220, 38, 38, 0.12)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center'
                  }}>
                    <ShieldCheck size={18} style={{ color: trustScore >= 70 ? '#059669' : trustScore >= 40 ? '#d97706' : '#dc2626' }} />
                  </div>
                  <div>
                    <h3 style={{ margin: 0, fontSize: '0.95rem', fontWeight: 700, color: 'var(--text)', lineHeight: 1.2 }}>
                      Feed Trust Ratio & Credibility Score
                    </h3>
                    <span style={{ fontSize: '0.72rem', color: 'var(--text-tertiary)' }}>
                      Real-time verification metrics across {sources.length} active feed sources
                    </span>
                  </div>
                </div>

                <div style={{
                  padding: '6px 14px',
                  borderRadius: 20,
                  fontSize: '0.78rem',
                  fontWeight: 800,
                  fontFamily: 'var(--font-mono)',
                  letterSpacing: '0.02em',
                  background: trustScore >= 70 ? 'rgba(5, 150, 105, 0.1)' : trustScore >= 40 ? 'rgba(217, 119, 6, 0.1)' : 'rgba(220, 38, 38, 0.1)',
                  color: trustScore >= 70 ? '#059669' : trustScore >= 40 ? '#d97706' : '#dc2626',
                  border: `1px solid ${trustScore >= 70 ? 'rgba(5, 150, 105, 0.3)' : trustScore >= 40 ? 'rgba(217, 119, 6, 0.3)' : 'rgba(220, 38, 38, 0.3)'}`,
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6
                }}>
                  <span>Trust Score:</span>
                  <span style={{ fontSize: '0.88rem' }}>{trustScore}/100</span>
                </div>
              </div>

              {/* Progress Bar Container */}
              <div style={{
                display: 'flex',
                height: 12,
                borderRadius: 8,
                overflow: 'hidden',
                background: 'rgba(100, 116, 139, 0.12)',
                marginBottom: 16,
                gap: 2,
                padding: 2
              }}>
                {verifiedPct > 0 && (
                  <div style={{
                    width: `${verifiedPct}%`,
                    background: 'linear-gradient(90deg, #059669, #10b981)',
                    borderRadius: '6px 0 0 6px',
                    transition: 'width 0.4s cubic-bezier(0.4, 0, 0.2, 1)'
                  }} title={`Verified Tier-1: ${verifiedPct}% (${verifiedCount} feeds)`} />
                )}
                {regionalPct > 0 && (
                  <div style={{
                    width: `${regionalPct}%`,
                    background: 'linear-gradient(90deg, #d97706, #f59e0b)',
                    transition: 'width 0.4s cubic-bezier(0.4, 0, 0.2, 1)'
                  }} title={`Regional Tier-2: ${regionalPct}% (${regionalCount} feeds)`} />
                )}
                {unverifiedPct > 0 && (
                  <div style={{
                    width: `${unverifiedPct}%`,
                    background: 'linear-gradient(90deg, #dc2626, #ef4444)',
                    borderRadius: '0 6px 6px 0',
                    transition: 'width 0.4s cubic-bezier(0.4, 0, 0.2, 1)'
                  }} title={`Unverified Tier-3: ${unverifiedPct}% (${unverifiedCount} feeds)`} />
                )}
              </div>

              {/* Metric Stat Cards Grid */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12 }}>
                
                {/* Verified Metric */}
                <div style={{
                  background: 'var(--bg)',
                  border: '1px solid var(--border)',
                  borderLeft: '4px solid #059669',
                  borderRadius: 8,
                  padding: '10px 14px',
                  display: 'flex',
                  justify: 'space-between',
                  alignItems: 'center'
                }}>
                  <div>
                    <div style={{ fontSize: '0.72rem', fontWeight: 600, color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: 5 }}>
                      <span style={{ width: 7, height: 7, borderRadius: '50%', background: '#059669' }} /> Verified (Tier 1)
                    </div>
                    <div style={{ fontSize: '1.05rem', fontWeight: 800, color: 'var(--text)', marginTop: 2 }}>
                      {verifiedCount} <span style={{ fontSize: '0.75rem', fontWeight: 500, color: 'var(--text-tertiary)' }}>feeds</span>
                    </div>
                  </div>
                  <div style={{ fontSize: '1rem', fontWeight: 800, color: '#059669', fontFamily: 'var(--font-mono)' }}>
                    {verifiedPct}%
                  </div>
                </div>

                {/* Regional Metric */}
                <div style={{
                  background: 'var(--bg)',
                  border: '1px solid var(--border)',
                  borderLeft: '4px solid #d97706',
                  borderRadius: 8,
                  padding: '10px 14px',
                  display: 'flex',
                  justify: 'space-between',
                  alignItems: 'center'
                }}>
                  <div>
                    <div style={{ fontSize: '0.72rem', fontWeight: 600, color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: 5 }}>
                      <span style={{ width: 7, height: 7, borderRadius: '50%', background: '#d97706' }} /> Regional (Tier 2)
                    </div>
                    <div style={{ fontSize: '1.05rem', fontWeight: 800, color: 'var(--text)', marginTop: 2 }}>
                      {regionalCount} <span style={{ fontSize: '0.75rem', fontWeight: 500, color: 'var(--text-tertiary)' }}>feeds</span>
                    </div>
                  </div>
                  <div style={{ fontSize: '1rem', fontWeight: 800, color: '#d97706', fontFamily: 'var(--font-mono)' }}>
                    {regionalPct}%
                  </div>
                </div>

                {/* Unverified Metric */}
                <div style={{
                  background: 'var(--bg)',
                  border: '1px solid var(--border)',
                  borderLeft: '4px solid #dc2626',
                  borderRadius: 8,
                  padding: '10px 14px',
                  display: 'flex',
                  justify: 'space-between',
                  alignItems: 'center'
                }}>
                  <div>
                    <div style={{ fontSize: '0.72rem', fontWeight: 600, color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: 5 }}>
                      <span style={{ width: 7, height: 7, borderRadius: '50%', background: '#dc2626' }} /> Unverified (Tier 3)
                    </div>
                    <div style={{ fontSize: '1.05rem', fontWeight: 800, color: 'var(--text)', marginTop: 2 }}>
                      {unverifiedCount} <span style={{ fontSize: '0.75rem', fontWeight: 500, color: 'var(--text-tertiary)' }}>feeds</span>
                    </div>
                  </div>
                  <div style={{ fontSize: '1rem', fontWeight: 800, color: '#dc2626', fontFamily: 'var(--font-mono)' }}>
                    {unverifiedPct}%
                  </div>
                </div>

              </div>
            </div>
          )}

          {/* Add Source Form */}
          {showAddForm ? (
            <form onSubmit={handleAddSource} style={{ padding: '16px 0', borderBottom: '1px solid var(--border)', marginBottom: 16 }}>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'flex-end' }}>
                <div className="auth-form-group" style={{ flex: 1, minWidth: 140, marginBottom: 0 }}>
                  <label>Name</label>
                  <input className="input-field" placeholder="Reuters Tech" value={name} onChange={e => setName(e.target.value)} required />
                </div>
                <div className="auth-form-group" style={{ flex: 2, minWidth: 200, marginBottom: 0 }}>
                  <label>RSS Feed URL</label>
                  <input className="input-field" placeholder="https://feeds.reuters.com/..." value={url} onChange={e => setUrl(e.target.value)} required />
                </div>
                <div className="auth-form-group" style={{ minWidth: 110, marginBottom: 0 }}>
                  <label>Category</label>
                  <select className="select-field" value={category} onChange={e => setCategory(e.target.value)} style={{ width: '100%' }}>
                    <option>Technology</option>
                    <option>Finance</option>
                    <option>Healthcare</option>
                    <option>World</option>
                  </select>
                </div>
                <div className="auth-form-group" style={{ minWidth: 110, marginBottom: 0 }}>
                  <label>Credibility</label>
                  <select className="select-field" value={credibilityTier} onChange={e => setCredibilityTier(e.target.value)} style={{ width: '100%' }}>
                    <option value="verified">Verified</option>
                    <option value="regional">Regional</option>
                    <option value="unverified">Unverified</option>
                  </select>
                </div>
                <button type="submit" className="btn btn-primary" style={{ height: 38 }}>
                  <Plus size={13} /> Add
                </button>
                <button type="button" className="btn btn-ghost" onClick={() => setShowAddForm(false)} style={{ height: 38 }}>
                  Cancel
                </button>
              </div>
            </form>
          ) : (
            <div style={{ marginBottom: 16 }}>
              <button className="btn" onClick={() => setShowAddForm(true)}>
                <Plus size={13} /> Add Feed Source
              </button>
            </div>
          )}

          {/* Per-Source Ingestion Failures Alert */}
          {syncResult && syncResult.details && (
            <div style={{ marginBottom: 16 }}>
              <div className="meta" style={{ marginBottom: 8 }}>Last Ingestion Feed Report</div>
              {syncResult.details.map((detail, idx) => (
                <div
                  key={idx}
                  style={{
                    padding: '8px 12px',
                    marginBottom: 4,
                    borderRadius: 'var(--radius)',
                    border: '1px solid var(--border)',
                    background: detail.status === 'failed' ? 'rgba(221,68,68,0.06)' : 'var(--bg-surface)',
                    display: 'flex',
                    alignItems: 'center',
                    justify: 'space-between',
                    fontSize: '0.78rem'
                  }}
                >
                  <span style={{ fontWeight: 500, color: 'var(--text)' }}>{detail.sourceName}</span>
                  {detail.status === 'failed' ? (
                    <span style={{ color: 'var(--error)', display: 'flex', alignItems: 'center', gap: 4 }}>
                      <AlertTriangle size={12} /> {detail.error || 'Parse Failed'}
                    </span>
                  ) : (
                    <span style={{ color: 'var(--success)', display: 'flex', alignItems: 'center', gap: 4 }}>
                      <CheckCircle size={12} /> {detail.newArticlesSaved} new articles
                    </span>
                  )}
                </div>
              ))}
            </div>
          )}

          {/* Sources Table — sorted safest to unsafe */}
          {sortedSources.length > 0 && (
            <table className="data-table">
              <thead>
                <tr>
                  <th>#</th>
                  <th>Source</th>
                  <th>Category</th>
                  <th>Credibility</th>
                  <th>Trust</th>
                  <th>Status</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {sortedSources.map((source, idx) => {
                  const tier = getTierKey(source);
                  const trustColor = tier === 'verified' ? '#059669' : tier === 'regional' ? '#d97706' : '#dc2626';
                  const trustLabel = tier === 'verified' ? 'Safe' : tier === 'regional' ? 'Moderate' : 'Unsafe';
                  const trustPct = tier === 'verified' ? 100 : tier === 'regional' ? 60 : 20;
                  const trustIcon = tier === 'verified' ? <ShieldCheck size={14} style={{ color: trustColor }} /> :
                                    tier === 'regional' ? <Shield size={14} style={{ color: trustColor }} /> :
                                    <ShieldAlert size={14} style={{ color: trustColor }} />;

                  return (
                    <tr key={source.id}>
                      <td>
                        <span style={{
                          fontSize: '0.68rem', fontWeight: 700, color: 'var(--text-tertiary)',
                          fontFamily: 'var(--font-mono)', width: 22, textAlign: 'center', display: 'inline-block'
                        }}>
                          {idx + 1}
                        </span>
                      </td>
                      <td>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                          <span style={{ fontWeight: 500, color: 'var(--text)' }}>{source.name}</span>
                          <a href={source.url} target="_blank" rel="noreferrer" className="meta" style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                            {source.url.length > 40 ? source.url.substring(0, 40) + '...' : source.url}
                            <ExternalLink size={9} />
                          </a>
                        </div>
                      </td>
                      <td><span className="badge">{source.category}</span></td>
                      <td>
                        <select
                          className="select-field"
                          value={source.credibility_tier || 'unverified'}
                          onChange={e => updateCredibilityTier(source, e.target.value)}
                          style={{ padding: '2px 6px', fontSize: '0.68rem', fontFamily: 'var(--font-mono)' }}
                        >
                          <option value="verified">Verified</option>
                          <option value="regional">Regional</option>
                          <option value="unverified">Unverified</option>
                        </select>
                      </td>
                      <td>
                        <span style={{
                          display: 'inline-flex', alignItems: 'center', gap: 4,
                          fontSize: '0.68rem', fontWeight: 700, color: trustColor,
                          padding: '3px 8px', borderRadius: 6,
                          background: tier === 'verified' ? 'rgba(5,150,105,0.08)' : tier === 'regional' ? 'rgba(217,119,6,0.08)' : 'rgba(220,38,38,0.08)',
                          border: `1px solid ${tier === 'verified' ? 'rgba(5,150,105,0.25)' : tier === 'regional' ? 'rgba(217,119,6,0.25)' : 'rgba(220,38,38,0.25)'}`
                        }}>
                          {trustIcon} {trustLabel} · {trustPct}%
                        </span>
                      </td>
                      <td>
                        <button className="btn-icon" onClick={() => toggleSourceActive(source)}>
                          {source.active ? (
                            <CheckCircle size={16} style={{ color: 'var(--success)' }} />
                          ) : (
                            <XCircle size={16} style={{ color: 'var(--text-muted)' }} />
                          )}
                        </button>
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        <button className="btn-icon" onClick={() => handleDeleteSource(source.id)}>
                          <Trash2 size={14} style={{ color: 'var(--error)' }} />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>

        {/* ====== SIDE RAIL ====== */}
        <div className="side-rail">

          {/* Trust Analysis */}
          <div className="rail-section">
            <div className="rail-section-title" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <ShieldCheck size={14} style={{ color: '#059669' }} /> Trust Analysis
            </div>
            <div className="rail-stat">
              <span className="stat-label">Real News Ratio</span>
              <span className="stat-value" style={{ color: realNewsPct >= 60 ? '#059669' : realNewsPct >= 40 ? '#d97706' : '#dc2626' }}>
                {realNewsPct}%
              </span>
            </div>
            <div className="rail-stat">
              <span className="stat-label">Unverified Ratio</span>
              <span className="stat-value" style={{ color: unverifiedPct <= 20 ? '#059669' : unverifiedPct <= 50 ? '#d97706' : '#dc2626' }}>
                {unverifiedPct}%
              </span>
            </div>
            <div className="rail-stat">
              <span className="stat-label">Overall Trust Score</span>
              <span className="stat-value" style={{ color: trustScore >= 70 ? '#059669' : trustScore >= 40 ? '#d97706' : '#dc2626', fontWeight: 800 }}>
                {trustScore}/100
              </span>
            </div>
            <div style={{
              marginTop: 8, padding: '8px 10px', borderRadius: 8, fontSize: '0.7rem', lineHeight: 1.5,
              background: trustScore >= 70 ? 'rgba(5,150,105,0.06)' : trustScore >= 40 ? 'rgba(217,119,6,0.06)' : 'rgba(220,38,38,0.06)',
              border: `1px solid ${trustScore >= 70 ? 'rgba(5,150,105,0.2)' : trustScore >= 40 ? 'rgba(217,119,6,0.2)' : 'rgba(220,38,38,0.2)'}`,
              color: 'var(--text-secondary)'
            }}>
              {trustScore >= 70
                ? '✓ Your feed is primarily sourced from verified outlets. High editorial integrity.'
                : trustScore >= 40
                ? '⚠ Mixed credibility. Consider adding more verified sources for balanced coverage.'
                : '⚠ High unverified ratio. Feed may contain unreliable or misleading content.'}
            </div>
          </div>

          {/* Service Health */}
          <div className="rail-section">
            <div className="rail-section-title">Service Health</div>
            <div className="rail-stat">
              <span className="stat-label">Node Service</span>
              <span className="stat-value" style={{ color: nodeStatus === 'online' ? 'var(--success)' : 'var(--error)' }}>
                {nodeStatus === 'online' ? '● Online' : '○ Offline'}
              </span>
            </div>
            <div className="rail-stat">
              <span className="stat-label">Django API</span>
              <span className="stat-value" style={{ color: djangoStatus === 'online' ? 'var(--success)' : 'var(--error)' }}>
                {djangoStatus === 'online' ? '● Online' : '○ Offline'}
              </span>
            </div>
          </div>

          <div className="rail-section">
            <div className="rail-section-title">Sync Engine</div>
            <button
              onClick={handleSync}
              className="btn btn-primary"
              style={{ width: '100%', justifyContent: 'center', fontSize: '0.72rem' }}
              disabled={syncing || nodeStatus === 'offline'}
            >
              {syncing ? (
                <><Loader2 size={13} className="loader-spinner" /> Syncing...</>
              ) : (
                <><RefreshCw size={13} /> Run Sync</>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
