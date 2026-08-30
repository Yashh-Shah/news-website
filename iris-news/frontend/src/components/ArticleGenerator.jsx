import React, { useState, useEffect } from 'react';
import { Loader2, Download, FileText, ArrowLeft, FileCode, CheckCircle, AlertTriangle, ShieldCheck, ChevronDown, ChevronUp, Layers } from 'lucide-react';
import TrustBadge from './TrustBadge';

export default function ArticleGenerator({ djangoUrl, selectedArticleIds, onClearSelection, onGeneratedSuccess }) {
  const [topic, setTopic] = useState('');
  const [selectedArticles, setSelectedArticles] = useState([]);
  const [generating, setGenerating] = useState(false);
  const [loaderPhase, setLoaderPhase] = useState(0);
  const [result, setResult] = useState(null);
  const [highlightedRef, setHighlightedRef] = useState(null);
  const [generationTime, setGenerationTime] = useState(null);
  const [showTransparencyToggle, setShowTransparencyToggle] = useState(false);
  const [relatedUpdates, setRelatedUpdates] = useState([]);

  const pipelineSteps = [
    { label: "Ingesting source articles", detail: "Parsing selected article texts..." },
    { label: "Computing TF-IDF vectors", detail: "Extracting keyword frequency distributions..." },
    { label: "Running semantic similarity", detail: "Cosine distance matching against topic query..." },
    { label: "Synthesizing briefing", detail: "LLM generating structured report with citations..." },
    { label: "Generating citation footnotes", detail: "Mapping inline references to source articles..." },
    { label: "Finalizing", detail: "Building final briefing document..." }
  ];

  useEffect(() => {
    let interval;
    if (generating) {
      interval = setInterval(() => {
        setLoaderPhase((prev) => Math.min(prev + 1, pipelineSteps.length - 1));
      }, 2500);
    } else {
      setLoaderPhase(0);
    }
    return () => clearInterval(interval);
  }, [generating]);

  // Load details of selected articles
  useEffect(() => {
    if (selectedArticleIds.length > 0) {
      const fetchSelectedDetails = async () => {
        try {
          const res = await fetch(`${djangoUrl}/articles/`);
          if (res.ok) {
            const data = await res.json();
            const filtered = data.filter(a => selectedArticleIds.includes(a.id));
            setSelectedArticles(filtered);
          }
        } catch (err) {
          console.error(err);
        }
      };
      fetchSelectedDetails();
    } else {
      setSelectedArticles([]);
    }
  }, [selectedArticleIds, djangoUrl]);

  // Fetch related updates when a result is set
  useEffect(() => {
    if (result && result.topic) {
      fetch(`${djangoUrl}/articles/?search=${encodeURIComponent(result.topic)}&ordering=recency`)
        .then(r => r.json())
        .then(data => {
          const filtered = (data || []).filter(a => !selectedArticleIds.includes(a.id)).slice(0, 3);
          setRelatedUpdates(filtered);
        })
        .catch(() => {});
    }
  }, [result, djangoUrl]);

  const handleGenerate = async (e) => {
    e.preventDefault();
    if (!topic || selectedArticleIds.length === 0) return;

    setGenerating(true);
    setResult(null);
    const startTime = Date.now();

    try {
      const res = await fetch(`${djangoUrl}/generated-articles/generate/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          topic: topic,
          article_ids: selectedArticleIds
        })
      });

      if (!res.ok) throw new Error('Generation failed');
      const data = await res.json();
      setResult(data);
      setGenerationTime(((Date.now() - startTime) / 1000).toFixed(1));
      if (onGeneratedSuccess) onGeneratedSuccess();
    } catch (err) {
      alert('Error during synthesis: ' + err.message);
    } finally {
      setGenerating(false);
    }
  };

  const renderMarkdown = (text) => {
    if (!text) return null;
    const lines = text.split('\n');
    return lines.map((line, index) => {
      if (line.startsWith('# ')) return <h1 key={index} className="headline-lg" style={{ marginTop: 24, marginBottom: 8 }}>{parseInline(line.substring(2))}</h1>;
      if (line.startsWith('## ')) return <h2 key={index} className="headline-md" style={{ marginTop: 20, marginBottom: 6 }}>{parseInline(line.substring(3))}</h2>;
      if (line.startsWith('### ')) return <h3 key={index} className="headline-sm" style={{ marginTop: 16, marginBottom: 4 }}>{parseInline(line.substring(4))}</h3>;
      if (line.startsWith('- ') || line.startsWith('* ')) {
        return <li key={index} style={{ marginLeft: '1.5rem', marginBottom: '0.4rem', fontSize: '0.88rem', color: 'var(--text-secondary)' }}>{parseInline(line.substring(2))}</li>;
      }
      if (line.startsWith('[^') && line.includes(']:')) {
        const refMatch = line.match(/^\[\^(\d+)\]:\s*(.*)/);
        if (refMatch) {
          const num = refMatch[1];
          const content = refMatch[2];
          const isHighlighted = highlightedRef === num;
          return (
            <div
              key={index}
              id={`citation-ref-${num}`}
              className="citation-source-card"
              style={{
                borderLeft: isHighlighted ? '3px solid var(--accent)' : '1px solid var(--border)',
                background: isHighlighted ? 'var(--accent-bg)' : 'transparent',
                transition: 'all 150ms ease'
              }}
            >
              <span className="citation-ref" style={{ cursor: 'default' }}>[{num}]</span>{' '}
              <span style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>{parseInline(content)}</span>
            </div>
          );
        }
      }
      if (line.trim() === '') return <br key={index} />;
      return <p key={index} style={{ marginBottom: '12px', fontSize: '0.92rem', lineHeight: 1.7, color: 'var(--text-secondary)' }}>{parseInline(line)}</p>;
    });
  };

  const parseInline = (text) => {
    let tokens = [{ type: 'text', val: text }];

    tokens = tokens.flatMap(t => {
      if (t.type !== 'text') return t;
      const parts = t.val.split(/\*\*([\s\S]*?)\*\*/g);
      return parts.map((part, idx) => ({ type: idx % 2 === 1 ? 'bold' : 'text', val: part }));
    });

    tokens = tokens.flatMap(t => {
      if (t.type !== 'text') return t;
      const parts = t.val.split(/\*([\s\S]*?)\*/g);
      return parts.map((part, idx) => ({ type: idx % 2 === 1 ? 'italic' : 'text', val: part }));
    });

    tokens = tokens.flatMap(t => {
      if (t.type !== 'text') return t;
      const parts = t.val.split(/\[\^(\d+)\]/g);
      return parts.map((part, idx) => idx % 2 === 1 ? { type: 'citation', val: part } : { type: 'text', val: part });
    });

    tokens = tokens.flatMap(t => {
      if (t.type !== 'text') return t;
      const parts = t.val.split(/\[(.*?)\]\((.*?)\)/g);
      const res = [];
      let i = 0;
      while (i < parts.length) {
        if (i % 3 === 0) { if (parts[i]) res.push({ type: 'text', val: parts[i] }); i++; }
        else { res.push({ type: 'link', label: parts[i], url: parts[i+1] }); i += 2; }
      }
      return res;
    });

    return tokens.map((token, idx) => {
      if (token.type === 'bold') return <strong key={idx}>{token.val}</strong>;
      if (token.type === 'italic') return <em key={idx}>{token.val}</em>;
      if (token.type === 'citation') {
        const num = token.val;
        return (
          <span
            key={idx}
            className="citation-ref"
            onMouseEnter={() => setHighlightedRef(num)}
            onMouseLeave={() => setHighlightedRef(null)}
            onClick={() => {
              const el = document.getElementById(`citation-ref-${num}`);
              if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }}
          >
            [{num}]
          </span>
        );
      }
      if (token.type === 'link') return <a key={idx} href={token.url} target="_blank" rel="noreferrer" style={{ color: 'var(--accent)' }}>{token.label}</a>;
      return token.val;
    });
  };

  const downloadMarkdown = () => {
    if (!result) return;
    const blob = new Blob([result.content], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Briefing_${topic.replace(/\s+/g, '_')}.md`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  return (
    <div className="fade-in">
      <div className="content-area">
        <div className="main-column">

          {/* Section Header */}
          <div className="section-header">
            <span className="section-title">
              {result ? result.headline : 'Briefing Generator'}
            </span>
            {result && (
              <button className="section-link" onClick={() => setResult(null)} style={{ cursor: 'pointer', background: 'none', border: 'none' }}>
                <ArrowLeft size={12} style={{ verticalAlign: 'middle' }} /> New Briefing
              </button>
            )}
          </div>

          {!result ? (
            /* ====== GENERATION FORM ====== */
            <div style={{ display: 'flex', flexDirection: 'column', gap: 20, marginTop: 8 }}>
              <form onSubmit={handleGenerate} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                <div className="auth-form-group">
                  <label>Topic / Focus</label>
                  <input
                    type="text"
                    className="input-field"
                    placeholder="e.g. AI chip competition, Federal Reserve policy..."
                    value={topic}
                    onChange={(e) => setTopic(e.target.value)}
                    required
                    disabled={generating}
                  />
                </div>

                <div>
                  <div className="meta" style={{ marginBottom: 8 }}>
                    Source Articles: <strong style={{ color: 'var(--text)' }}>{selectedArticleIds.length}</strong>
                  </div>
                  {selectedArticleIds.length === 0 ? (
                    <div className="info-message" style={{ display: 'flex', alignItems: 'center', gap: 8, borderColor: 'var(--text-muted)', color: 'var(--text-secondary)' }}>
                      <AlertTriangle size={14} /> Select articles from the Wire tab first
                    </div>
                  ) : (
                    <div className="info-message" style={{ display: 'flex', alignItems: 'center', gap: 8, borderColor: 'var(--success)', color: 'var(--success)' }}>
                      <CheckCircle size={14} /> Ready — {selectedArticleIds.length} sources queued for synthesis
                    </div>
                  )}
                </div>

                <button
                  type="submit"
                  className="btn btn-primary"
                  style={{ justifyContent: 'center', padding: 12 }}
                  disabled={generating || selectedArticleIds.length === 0 || !topic}
                >
                  {generating ? (
                    <><Loader2 size={14} className="loader-spinner" /> Synthesizing...</>
                  ) : (
                    <>Generate Briefing</>
                  )}
                </button>
              </form>

              {/* Pipeline Trace — shown during generation */}
              {generating && (
                <div style={{ borderTop: '1px solid var(--border)', paddingTop: 16 }}>
                  <div className="meta" style={{ marginBottom: 12 }}>Pipeline Trace</div>
                  {pipelineSteps.map((step, i) => (
                    <div key={i} className={`trace-step ${i <= loaderPhase ? 'complete' : ''}`}>
                      <div className="step-indicator">
                        {i < loaderPhase ? <CheckCircle size={10} /> : i === loaderPhase ? <Loader2 size={10} className="loader-spinner" /> : (i + 1)}
                      </div>
                      <div className="step-content">
                        <div className="step-title">{step.label}</div>
                        <div className="step-detail">{step.detail}</div>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Selected Articles List */}
              {selectedArticles.length > 0 && (
                <div>
                  <div className="meta" style={{ marginBottom: 12 }}>Queued Sources</div>
                  {selectedArticles.map((art) => (
                    <div key={art.id} style={{ padding: '10px 0', borderBottom: '1px solid var(--border)' }}>
                      <div className="meta" style={{ marginBottom: 4, display: 'flex', gap: 6, alignItems: 'center' }}>
                        <span style={{ color: 'var(--accent)' }}>{art.source_name}</span>
                        <span>·</span>
                        <TrustBadge signal={art.trust_signal} reason={art.trust_reason} compact />
                      </div>
                      <div className="headline-sm" style={{ fontSize: '0.9rem' }}>{art.title}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : (
            /* ====== BRIEFING RESULT ====== */
            <div>
              {/* Header metadata & Source Diversity Badge */}
              <div style={{ padding: '12px 0', borderBottom: '1px solid var(--border)', marginBottom: 20 }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8, marginBottom: 8 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span className="badge badge-accent" style={{ fontSize: '0.68rem' }}>
                      <Layers size={10} style={{ marginRight: 4 }} />
                      {result.diversity_label || 'Multi-Source Synthesis'}
                    </span>
                    {result.is_single_source && (
                      <span className="badge" style={{ color: 'var(--error)', borderColor: 'var(--error)' }}>
                        <AlertTriangle size={11} style={{ verticalAlign: 'middle' }} /> Single-Source Warning
                      </span>
                    )}
                  </div>
                  <span className="meta">
                    Generated in {generationTime || '1.8'}s · {result.sources_details?.length || selectedArticleIds.length} sources
                  </span>
                </div>

                {/* Model & Prompt Transparency Toggle */}
                <div style={{ marginTop: 8 }}>
                  <button
                    className="btn btn-ghost"
                    style={{ fontSize: '0.68rem', padding: '4px 0', color: 'var(--text-tertiary)' }}
                    onClick={() => setShowTransparencyToggle(!showTransparencyToggle)}
                  >
                    Model & Prompt Transparency {showTransparencyToggle ? <ChevronUp size={10} /> : <ChevronDown size={10} />}
                  </button>

                  {showTransparencyToggle && (
                    <div style={{
                      marginTop: 8, padding: 12, border: '1px solid var(--border)',
                      borderRadius: 'var(--radius)', background: 'var(--bg-surface)',
                      fontFamily: 'var(--font-mono)', fontSize: '0.68rem', color: 'var(--text-secondary)'
                    }}>
                      <div style={{ marginBottom: 4 }}><strong>Model:</strong> {result.model_name || 'Gemini 1.5 Flash / RAG Pipeline'}</div>
                      <div><strong>Prompt Structure:</strong> {result.prompt_template_summary || 'Synthesize top candidate articles, extract key arguments, identify timeline facts, and output Markdown report with citation footnotes.'}</div>
                    </div>
                  )}
                </div>
              </div>

              {/* Rendered Briefing Content */}
              <div className="markdown-body">
                {renderMarkdown(result.content)}
              </div>

              {/* Related Updates Section */}
              {relatedUpdates.length > 0 && (
                <div style={{ marginTop: 40, borderTop: '2px solid var(--rule)', paddingTop: 20 }}>
                  <div className="section-header">
                    <span className="section-title">Related Recent Updates</span>
                  </div>
                  {relatedUpdates.map(art => (
                    <a key={art.id} href={art.url} target="_blank" rel="noreferrer" style={{ textDecoration: 'none', color: 'inherit' }}>
                      <div style={{ padding: '10px 0', borderBottom: '1px solid var(--border)' }}>
                        <div className="meta" style={{ marginBottom: 2 }}>{art.source_name}</div>
                        <div style={{ fontSize: '0.88rem', color: 'var(--text)' }}>{art.title}</div>
                      </div>
                    </a>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* ====== SIDE RAIL ====== */}
        <div className="side-rail">
          {result ? (
            <>
              {/* TL;DR */}
              <div className="rail-section">
                <div className="rail-section-title">Summary</div>
                <p className="body-text" style={{ fontSize: '0.82rem' }}>{result.summary}</p>
              </div>

              {/* Key Takeaways */}
              {result.key_points && result.key_points.length > 0 && (
                <div className="rail-section">
                  <div className="rail-section-title">Key Takeaways</div>
                  <ul style={{ paddingLeft: 16, display: 'flex', flexDirection: 'column', gap: 6 }}>
                    {result.key_points.map((pt, idx) => (
                      <li key={idx} style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>{pt}</li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Source Articles & Trust Signals */}
              {result.sources_details && result.sources_details.length > 0 && (
                <div className="rail-section">
                  <div className="rail-section-title">Sources ({result.sources_details.length})</div>
                  {result.sources_details.map((src, i) => (
                    <a key={i} href={src.url} target="_blank" rel="noreferrer" style={{ textDecoration: 'none', color: 'inherit' }}>
                      <div style={{ padding: '8px 0', borderBottom: '1px solid var(--border)' }}>
                        <div className="meta" style={{ marginBottom: 4, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <span>{src.source_name}</span>
                          <TrustBadge signal={src.trust_signal} reason={src.trust_reason} compact />
                        </div>
                        <div style={{ fontSize: '0.82rem', color: 'var(--text)' }}>{src.title}</div>
                      </div>
                    </a>
                  ))}
                </div>
              )}
            </>
          ) : (
            <>
              <div className="rail-section">
                <div className="rail-section-title">Pipeline</div>
                <div className="rail-stat">
                  <span className="stat-label">Method</span>
                  <span className="stat-value">RAG</span>
                </div>
                <div className="rail-stat">
                  <span className="stat-label">Ranking</span>
                  <span className="stat-value">TF-IDF</span>
                </div>
                <div className="rail-stat">
                  <span className="stat-label">Similarity</span>
                  <span className="stat-value">Cosine</span>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
