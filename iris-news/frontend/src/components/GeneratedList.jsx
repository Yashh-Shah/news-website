import React, { useState, useEffect } from 'react';
import { Calendar, Tag, FileText, ArrowRight, Download, FileCode, Search, Award } from 'lucide-react';

export default function GeneratedList({ djangoUrl, refreshTrigger }) {
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(false);
  const [selectedReport, setSelectedReport] = useState(null);
  const [search, setSearch] = useState('');
  
  // Hover highlighted citation index state
  const [highlightedRef, setHighlightedRef] = useState(null);

  const fetchReports = async () => {
    setLoading(true);
    try {
      const res = await fetch(`${djangoUrl}/generated-articles/`);
      if (res.ok) {
        const data = await res.json();
        setReports(data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReports();
  }, [djangoUrl, refreshTrigger]);

  const formatDate = (dateStr) => {
    return new Date(dateStr).toLocaleDateString(undefined, {
      year: 'numeric', month: 'short', day: 'numeric'
    });
  };

  // Safe Simple Markdown Renderer (Headers, paragraphs, list items, bold, and interactive citations)
  const renderMarkdown = (text) => {
    if (!text) return null;
    
    const lines = text.split('\n');
    return lines.map((line, index) => {
      if (line.startsWith('# ')) {
        return <h1 key={index}>{parseInlineText(line.substring(2))}</h1>;
      }
      if (line.startsWith('## ')) {
        return <h2 key={index}>{parseInlineText(line.substring(3))}</h2>;
      }
      if (line.startsWith('### ')) {
        return <h3 key={index}>{parseInlineText(line.substring(4))}</h3>;
      }
      if (line.startsWith('- ') || line.startsWith('* ')) {
        return <li key={index} style={{ marginLeft: '1.5rem', marginBottom: '0.4rem' }}>{parseInlineText(line.substring(2))}</li>;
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
              style={{ 
                padding: '0.5rem', 
                borderRadius: '6px', 
                fontSize: '0.85rem', 
                color: 'rgba(255,255,255,0.7)',
                background: isHighlighted ? 'rgba(139,92,246,0.15)' : 'transparent',
                borderLeft: isHighlighted ? '3px solid var(--primary)' : '1px solid transparent',
                transition: 'var(--transition-smooth)',
                marginBottom: '0.3rem'
              }}
            >
              <strong>[{num}]</strong> {parseInlineText(content)}
            </div>
          );
        }
      }
      if (line.trim() === '') return <br key={index} />;

      return <p key={index}>{parseInlineText(line)}</p>;
    });
  };

  const parseInlineText = (text) => {
    let tokens = [{ type: 'text', val: text }];

    // Parse Bold: **
    tokens = tokens.flatMap(t => {
      if (t.type !== 'text') return t;
      const parts = t.val.split(/\*\*([\s\S]*?)\*\*/g);
      return parts.map((part, idx) => ({
        type: idx % 2 === 1 ? 'bold' : 'text',
        val: part
      }));
    });

    // Parse Italic: *
    tokens = tokens.flatMap(t => {
      if (t.type !== 'text') return t;
      const parts = t.val.split(/\*([\s\S]*?)\*/g);
      return parts.map((part, idx) => ({
        type: idx % 2 === 1 ? 'italic' : 'text',
        val: part
      }));
    });

    // Parse Footnote Citations: [^1]
    tokens = tokens.flatMap(t => {
      if (t.type !== 'text') return t;
      const parts = t.val.split(/\[\^(\d+)\]/g);
      return parts.map((part, idx) => {
        if (idx % 2 === 1) {
          return { type: 'citation', val: part };
        }
        return { type: 'text', val: part };
      });
    });

    // Parse Links: [text](url)
    tokens = tokens.flatMap(t => {
      if (t.type !== 'text') return t;
      const parts = t.val.split(/\[(.*?)\]\((.*?)\)/g);
      const res = [];
      let i = 0;
      while (i < parts.length) {
        if (i % 3 === 0) {
          if (parts[i]) res.push({ type: 'text', val: parts[i] });
          i++;
        } else {
          res.push({ type: 'link', label: parts[i], url: parts[i+1] });
          i += 2;
        }
      }
      return res;
    });

    return tokens.map((token, idx) => {
      if (token.type === 'bold') return <strong key={idx} style={{ color: '#fff' }}>{token.val}</strong>;
      if (token.type === 'italic') return <em key={idx}>{token.val}</em>;
      if (token.type === 'citation') {
        const num = token.val;
        return (
          <sup 
            key={idx} 
            style={{ 
              color: 'var(--secondary)', 
              fontWeight: 'bold', 
              cursor: 'pointer', 
              padding: '0 3px',
              background: highlightedRef === num ? 'rgba(6, 182, 212, 0.25)' : 'rgba(255,255,255,0.05)',
              borderRadius: '3px',
              marginLeft: '2px'
            }}
            onMouseEnter={() => setHighlightedRef(num)}
            onMouseLeave={() => setHighlightedRef(null)}
            onClick={() => {
              const el = document.getElementById(`citation-ref-${num}`);
              if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }}
          >
            {num}
          </sup>
        );
      }
      if (token.type === 'link') {
        return (
          <a key={idx} href={token.url} target="_blank" rel="noreferrer" style={{ color: 'var(--secondary)', textDecoration: 'underline' }}>
            {token.label}
          </a>
        );
      }
      return token.val;
    });
  };

  const downloadMarkdown = (rep) => {
    const blob = new Blob([rep.content], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Synthesized_Report_${rep.topic.replace(/\s+/g, '_')}.md`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const downloadHTML = (rep) => {
    const htmlContent = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>${rep.headline}</title>
  <style>
    body { font-family: system-ui, -apple-system, sans-serif; line-height: 1.6; max-width: 800px; margin: 40px auto; padding: 0 20px; color: #333; }
    h1 { border-bottom: 2px solid #eaecef; padding-bottom: 10px; color: #1a1a1a; }
    h2 { color: #2c3e50; margin-top: 30px; }
    p { margin-bottom: 20px; text-align: justify; }
    blockquote { border-left: 4px solid #8b5cf6; padding-left: 15px; margin: 20px 0; color: #666; font-style: italic; }
    sup { color: #06b6d4; font-weight: bold; }
    .tldr { background: #f3f4f6; border-radius: 8px; padding: 15px; margin-bottom: 25px; border-left: 4px solid #06b6d4; }
    .key-points { background: #f9fafb; border: 1px solid #e5e7eb; border-radius: 8px; padding: 20px; margin-bottom: 25px; }
  </style>
</head>
<body>
  <h1>${rep.headline}</h1>
  <div class="tldr"><strong>TL;DR Summary:</strong> ${rep.summary}</div>
  <div class="key-points">
    <h3>Key Takeaways:</h3>
    <ul>
      ${rep.key_points.map(pt => `<li>${pt}</li>`).join('')}
    </ul>
  </div>
  <div>
    ${rep.content
      .replace(/^#\s+(.*)/gm, '<h1>$1</h1>')
      .replace(/^##\s+(.*)/gm, '<h2>$1</h2>')
      .replace(/^###\s+(.*)/gm, '<h3>$1</h3>')
      .replace(/^\*\s+(.*)/gm, '<li>$1</li>')
      .replace(/^\-\s+(.*)/gm, '<li>$1</li>')
      .replace(/\*\*([\s\S]*?)\*\*/g, '<strong>$1</strong>')
      .replace(/\*([\s\S]*?)\*/g, '<em>$1</em>')
      .replace(/\n\n/g, '<p></p>')
    }
  </div>
</body>
</html>
    `;
    const blob = new Blob([htmlContent], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Synthesized_Report_${rep.topic.replace(/\s+/g, '_')}.html`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const filteredReports = reports.filter(r => 
    r.topic.toLowerCase().includes(search.toLowerCase()) || 
    r.headline.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      
      {!selectedReport ? (
        <>
          {/* Search bar */}
          <div className="glass-panel" style={{ padding: '1rem', display: 'flex', alignItems: 'center', gap: '1rem' }}>
            <div style={{ position: 'relative', width: '100%', maxWidth: '400px' }}>
              <input 
                type="text" 
                className="input-field" 
                placeholder="Search generated articles by topic or title..." 
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                style={{ paddingLeft: '2.5rem' }}
              />
              <Search size={18} style={{ position: 'absolute', left: '0.85rem', top: '50%', transform: 'translateY(-50%)', color: 'rgba(255,255,255,0.4)' }} />
            </div>
            <span style={{ fontSize: '0.85rem', color: 'rgba(255,255,255,0.4)' }}>
              Showing {filteredReports.length} report(s)
            </span>
          </div>

          {/* List of Reports */}
          {loading ? (
            <div style={{ textAlign: 'center', padding: '3rem' }}>Loading reports...</div>
          ) : filteredReports.length === 0 ? (
            <div className="glass-panel" style={{ padding: '4rem 2rem', textAlign: 'center', color: 'rgba(255,255,255,0.4)' }}>
              No synthesized articles found. Go to the "AI Synthesizer" tab to generate one.
            </div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(360px, 1fr))', gap: '1.25rem' }}>
              {filteredReports.map((rep) => (
                <div 
                  key={rep.id} 
                  className="glass-panel"
                  style={{ 
                    padding: '1.5rem', 
                    display: 'flex', 
                    flexDirection: 'column', 
                    justifyContent: 'space-between',
                    gap: '1rem',
                    cursor: 'pointer'
                  }}
                  onClick={() => setSelectedReport(rep)}
                >
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.75rem', color: 'rgba(255,255,255,0.4)' }}>
                      <span style={{ display: 'flex', alignItems: 'center', gap: '0.25rem', color: 'var(--primary)', fontWeight: 'bold' }}>
                        <Tag size={12} /> {rep.topic.toUpperCase()}
                      </span>
                      <span style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                        <Calendar size={12} /> {formatDate(rep.created_at)}
                      </span>
                    </div>

                    <h4 style={{ color: '#fff', fontSize: '1.1rem', fontWeight: 700, lineHeight: 1.4 }}>
                      {rep.headline}
                    </h4>

                    <p style={{ fontSize: '0.85rem', color: 'rgba(255,255,255,0.6)', display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                      {rep.summary}
                    </p>
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid rgba(255,255,255,0.05)', paddingTop: '0.75rem' }}>
                    <span style={{ fontSize: '0.75rem', color: 'rgba(255,255,255,0.4)' }}>
                      {rep.sources_details?.length || 0} source articles cited
                    </span>
                    
                    <span style={{ color: 'var(--secondary)', fontSize: '0.85rem', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '0.2rem' }}>
                      Read Article <ArrowRight size={14} />
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      ) : (
        /* Report Reader */
        <div>
          <button className="btn btn-outline" style={{ marginBottom: '1.5rem' }} onClick={() => setSelectedReport(null)}>
            &larr; Back to Saved Articles
          </button>

          <div style={{ display: 'grid', gridTemplateColumns: '3fr 1.2fr', gap: '2rem' }}>
            
            {/* Main Document */}
            <div className="glass-panel" style={{ padding: '2.5rem' }}>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginBottom: '1.5rem', borderBottom: '1px solid rgba(255,255,255,0.05)', paddingBottom: '1rem' }}>
                <button onClick={() => downloadMarkdown(selectedReport)} className="btn btn-outline" style={{ fontSize: '0.85rem', padding: '0.5rem 1rem' }}>
                  <FileText size={16} /> Export MD
                </button>
                <button onClick={() => downloadHTML(selectedReport)} className="btn btn-secondary" style={{ fontSize: '0.85rem', padding: '0.5rem 1rem' }}>
                  <FileCode size={16} /> Export HTML
                </button>
              </div>

              <div className="markdown-body">
                {renderMarkdown(selectedReport.content)}
              </div>
            </div>

            {/* Sidebar Details */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
              
              <div className="glass-panel" style={{ padding: '1.5rem', borderLeft: '4px solid var(--secondary)' }}>
                <h4 style={{ fontFamily: 'Outfit', color: 'white', marginBottom: '0.75rem' }}>TL;DR Summary</h4>
                <p style={{ fontSize: '0.9rem', color: 'rgba(255,255,255,0.8)', lineHeight: 1.5 }}>
                  {selectedReport.summary}
                </p>
              </div>

              <div className="glass-panel" style={{ padding: '1.5rem' }}>
                <h4 style={{ fontFamily: 'Outfit', color: 'white', marginBottom: '0.75rem' }}>Key Takeaways</h4>
                <ul style={{ paddingLeft: '1.25rem', display: 'flex', flexDirection: 'column', gap: '0.5rem', fontSize: '0.9rem', color: 'rgba(255,255,255,0.8)' }}>
                  {selectedReport.key_points.map((pt, idx) => (
                    <li key={idx} style={{ lineHeight: 1.4 }}>{pt}</li>
                  ))}
                </ul>
              </div>

              {selectedReport.implications && (
                <div className="glass-panel" style={{ padding: '1.5rem', borderLeft: '4px solid var(--accent)' }}>
                  <h4 style={{ fontFamily: 'Outfit', color: 'white', marginBottom: '0.75rem' }}>Implications & Outlook</h4>
                  <p style={{ fontSize: '0.9rem', color: 'rgba(255,255,255,0.8)', lineHeight: 1.5 }}>
                    {selectedReport.implications}
                  </p>
                </div>
              )}

              {/* Citations List */}
              <div className="glass-panel" style={{ padding: '1.5rem' }}>
                <h4 style={{ fontFamily: 'Outfit', color: 'white', marginBottom: '0.75rem' }}>Cited Sources ({selectedReport.sources_details?.length || 0})</h4>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                  {selectedReport.sources_details?.map((src, index) => (
                    <div key={src.id} className="glass-card" style={{ padding: '0.75rem', fontSize: '0.85rem' }}>
                      <strong>[{index + 1}] {src.source_name}</strong>
                      <p style={{ color: 'rgba(255,255,255,0.6)', marginTop: '0.2rem', fontSize: '0.8rem', lineHeight: 1.3 }}>{src.title}</p>
                    </div>
                  ))}
                </div>
              </div>

            </div>

          </div>
        </div>
      )}

    </div>
  );
}
