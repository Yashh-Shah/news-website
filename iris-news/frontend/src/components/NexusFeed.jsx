import React, { useState, useEffect, useRef } from 'react';
import { Heart, MessageCircle, Trash2, Paperclip, Send, X, Clock, Loader, MoreHorizontal, ArrowUpRight } from 'lucide-react';

const DJANGO_URL = 'http://127.0.0.1:8000/api';

const timeAgo = (dateStr) => {
  const s = Math.floor((Date.now() - new Date(dateStr).getTime()) / 1000);
  if (s < 60) return 'just now';
  if (s < 3600) return Math.floor(s / 60) + 'm ago';
  if (s < 86400) return Math.floor(s / 3600) + 'h ago';
  return Math.floor(s / 86400) + 'd ago';
};

const AVATAR_COLORS = ['#4f7df9','#34a853','#f5a623','#e34850','#8b5cf6','#06b6d4','#ec4899','#14b8a6'];
const getColor = (n) => AVATAR_COLORS[n.charCodeAt(0) % AVATAR_COLORS.length];

export default function NexusFeed({ user }) {
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);

  const [newPost, setNewPost] = useState('');
  const [posting, setPosting] = useState(false);
  const [showArticlePicker, setShowArticlePicker] = useState(false);
  const [attachedArticle, setAttachedArticle] = useState(null);
  const [articles, setArticles] = useState([]);
  const [articleSearch, setArticleSearch] = useState('');

  const [expandedComments, setExpandedComments] = useState({});
  const [commentsData, setCommentsData] = useState({});
  const [commentInputs, setCommentInputs] = useState({});
  const [postingComment, setPostingComment] = useState({});

  const authHeaders = () => ({
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${user.access || user.token}`
  });

  useEffect(() => { fetchPosts(1); }, []);

  const fetchPosts = async (pageNum) => {
    try {
      if (pageNum === 1) setLoading(true); else setLoadingMore(true);
      const res = await fetch(`${DJANGO_URL}/feed/?page=${pageNum}`, { headers: authHeaders() });
      const data = await res.json();
      if (pageNum === 1) setPosts(data.posts || []);
      else setPosts(prev => [...prev, ...(data.posts || [])]);
      setPage(data.page || pageNum);
      setHasMore(data.has_more || false);
    } catch (e) { console.error(e); }
    finally { setLoading(false); setLoadingMore(false); }
  };

  const handlePost = async () => {
    if (!newPost.trim() || newPost.length > 280) return;
    setPosting(true);
    try {
      const body = { content: newPost.trim() };
      if (attachedArticle) body.attached_article_id = attachedArticle.id;
      const res = await fetch(`${DJANGO_URL}/feed/`, { method: 'POST', headers: authHeaders(), body: JSON.stringify(body) });
      if (res.ok) { setNewPost(''); setAttachedArticle(null); fetchPosts(1); }
    } catch (e) { console.error(e); } finally { setPosting(false); }
  };

  const handleDelete = async (postId) => {
    if (!confirm('Delete this post?')) return;
    await fetch(`${DJANGO_URL}/feed/${postId}/`, { method: 'DELETE', headers: authHeaders() });
    setPosts(prev => prev.filter(p => p.id !== postId));
  };

  const handleLike = async (postId) => {
    const res = await fetch(`${DJANGO_URL}/feed/${postId}/like/`, { method: 'POST', headers: authHeaders() });
    const data = await res.json();
    setPosts(prev => prev.map(p => p.id === postId ? { ...p, liked_by_me: data.liked, likes_count: data.likes_count } : p));
  };

  const toggleComments = async (postId) => {
    const isExpanded = expandedComments[postId];
    setExpandedComments(prev => ({ ...prev, [postId]: !isExpanded }));
    if (!isExpanded && !commentsData[postId]) {
      const res = await fetch(`${DJANGO_URL}/feed/${postId}/comments/`, { headers: authHeaders() });
      const data = await res.json();
      setCommentsData(prev => ({ ...prev, [postId]: data }));
    }
  };

  const handleComment = async (postId) => {
    const content = (commentInputs[postId] || '').trim();
    if (!content) return;
    setPostingComment(prev => ({ ...prev, [postId]: true }));
    try {
      const res = await fetch(`${DJANGO_URL}/feed/${postId}/comments/`, { method: 'POST', headers: authHeaders(), body: JSON.stringify({ content }) });
      if (res.ok) {
        setCommentInputs(prev => ({ ...prev, [postId]: '' }));
        const cres = await fetch(`${DJANGO_URL}/feed/${postId}/comments/`, { headers: authHeaders() });
        const cdata = await cres.json();
        setCommentsData(prev => ({ ...prev, [postId]: cdata }));
        setPosts(prev => prev.map(p => p.id === postId ? { ...p, comment_count: (p.comment_count || 0) + 1 } : p));
      }
    } catch (e) { console.error(e); } finally { setPostingComment(prev => ({ ...prev, [postId]: false })); }
  };

  const fetchArticles = async () => {
    const res = await fetch(`${DJANGO_URL}/articles/?page_size=20`, { headers: authHeaders() });
    const data = await res.json();
    setArticles(data.results || data || []);
  };

  const charCount = newPost.length;

  return (
    <div className="fade-in" style={{ maxWidth: 620, margin: '0 auto' }}>

      {/* ===== COMPOSE ===== */}
      <div className="surface" style={{ marginBottom: 20, overflow: 'hidden' }}>
        <div className="pulse-compose">
          <div style={{ display: 'flex', gap: 12 }}>
            <div className="avatar" style={{ background: getColor(user.username) }}>
              {user.username[0].toUpperCase()}
            </div>
            <div style={{ flex: 1 }}>
              <textarea
                placeholder="Share your take on a story..."
                value={newPost}
                onChange={e => setNewPost(e.target.value)}
                rows={2}
              />

              {attachedArticle && (
                <div className="article-embed" style={{ marginTop: 10 }}>
                  <div className="article-embed-body" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <div>
                      <div className="article-embed-title">{attachedArticle.title}</div>
                      <div className="article-embed-source">{attachedArticle.source_name || 'News'}</div>
                    </div>
                    <button className="btn-icon" onClick={() => setAttachedArticle(null)} style={{ padding: 2 }}>
                      <X size={13} />
                    </button>
                  </div>
                </div>
              )}

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 12, paddingTop: 10, borderTop: '1px solid var(--divider)' }}>
                <button
                  className={`action-btn ${showArticlePicker ? 'active' : ''}`}
                  onClick={() => { setShowArticlePicker(!showArticlePicker); if (!articles.length) fetchArticles(); }}
                >
                  <Paperclip size={14} /> Attach story
                </button>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <span style={{ fontSize: 11, color: charCount > 280 ? 'var(--error)' : 'var(--text-tertiary)' }}>
                    {charCount}/280
                  </span>
                  <button className="btn btn-primary" onClick={handlePost} disabled={!newPost.trim() || charCount > 280 || posting} style={{ fontSize: 12, padding: '6px 14px' }}>
                    {posting ? <Loader size={13} className="spin-slow" /> : <Send size={13} />}
                    Post
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>

        {showArticlePicker && (
          <div style={{ borderTop: '1px solid var(--border)', padding: 16, maxHeight: 260, overflowY: 'auto' }}>
            <input className="input-field" placeholder="Search articles..." value={articleSearch} onChange={e => setArticleSearch(e.target.value)} style={{ marginBottom: 10, fontSize: 13, padding: '7px 10px' }} />
            {articles.filter(a => a.title.toLowerCase().includes(articleSearch.toLowerCase())).slice(0, 8).map(a => (
              <div key={a.id} onClick={() => { setAttachedArticle(a); setShowArticlePicker(false); setArticleSearch(''); }}
                className="article-card-compact" style={{ padding: '8px 4px', cursor: 'pointer' }}
              >
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 13, fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{a.title}</div>
                  <div style={{ fontSize: 11, color: 'var(--text-tertiary)' }}>{a.source?.name || a.source_name || ''}</div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* ===== POSTS ===== */}
      {loading ? (
        <div className="surface" style={{ overflow: 'hidden' }}>
          {[1, 2, 3].map(i => (
            <div key={i} style={{ padding: 20, borderBottom: '1px solid var(--divider)' }}>
              <div style={{ display: 'flex', gap: 10 }}>
                <div className="skeleton-avatar" />
                <div style={{ flex: 1 }}>
                  <div className="skeleton-line" style={{ width: '30%' }} />
                  <div className="skeleton-line" style={{ width: '80%' }} />
                  <div className="skeleton-block" style={{ height: 60, marginTop: 8 }} />
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : posts.length === 0 ? (
        <div className="empty-state">
          <h3>Pulse is quiet</h3>
          <p>Share your take on a story to start the conversation.</p>
        </div>
      ) : (
        <div className="surface" style={{ overflow: 'hidden' }}>
          {posts.map(post => (
            <div key={post.id} className="pulse-post">
              {/* Author row */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                <div className="avatar-sm avatar" style={{ background: getColor(post.author), width: 24, height: 24, fontSize: 11 }}>
                  {post.author_initial}
                </div>
                <span style={{ fontWeight: 600, fontSize: 13 }}>{post.author}</span>
                {post.attached_article && <span style={{ fontSize: 12, color: 'var(--text-tertiary)' }}>shared a story</span>}
                <span style={{ fontSize: 12, color: 'var(--text-tertiary)', marginLeft: 'auto' }}>{timeAgo(post.created_at)}</span>
              </div>

              {/* Commentary */}
              <p style={{ fontSize: 14, lineHeight: 1.6, color: 'var(--text-primary)', marginBottom: post.attached_article ? 10 : 0 }}>
                {post.content}
              </p>

              {/* Attached article (prominent) */}
              {post.attached_article && (
                <div className="article-embed" onClick={() => window.open(post.attached_article.url || '#', '_blank')} style={{ marginBottom: 8 }}>
                  {post.attached_article.image_url && (
                    <img src={post.attached_article.image_url} alt="" style={{ width: '100%', height: 120, objectFit: 'cover', display: 'block' }} onError={e => e.target.style.display = 'none'} />
                  )}
                  <div className="article-embed-body">
                    <div className="article-embed-title">{post.attached_article.title}</div>
                    <div className="article-embed-source">{post.attached_article.source_name}</div>
                  </div>
                </div>
              )}

              {/* Actions */}
              <div className="article-actions" style={{ marginTop: 8 }}>
                <button className={`action-btn ${post.liked_by_me ? 'liked' : ''}`} onClick={() => handleLike(post.id)}>
                  <Heart size={14} fill={post.liked_by_me ? 'currentColor' : 'none'} />
                  {post.likes_count > 0 && <span>{post.likes_count}</span>}
                </button>
                <button className="action-btn" onClick={() => toggleComments(post.id)}>
                  <MessageCircle size={14} />
                  {post.comment_count > 0 && <span>{post.comment_count}</span>}
                </button>
                {post.author === user.username && (
                  <button className="action-btn" onClick={() => handleDelete(post.id)} style={{ marginLeft: 'auto' }}>
                    <Trash2 size={14} />
                  </button>
                )}
              </div>

              {/* Comments */}
              {expandedComments[post.id] && (
                <div style={{ marginTop: 12, paddingTop: 12, borderTop: '1px solid var(--divider)' }}>
                  {(commentsData[post.id] || []).map(c => (
                    <div key={c.id} style={{ display: 'flex', gap: 8, marginBottom: 10 }}>
                      <div className="avatar-sm avatar" style={{ background: getColor(c.author), width: 22, height: 22, fontSize: 10 }}>
                        {c.author_initial}
                      </div>
                      <div>
                        <div style={{ display: 'flex', gap: 6, alignItems: 'center', marginBottom: 2 }}>
                          <span style={{ fontWeight: 600, fontSize: 12 }}>{c.author}</span>
                          <span style={{ color: 'var(--text-tertiary)', fontSize: 11 }}>{timeAgo(c.created_at)}</span>
                        </div>
                        <p style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.4 }}>{c.content}</p>
                      </div>
                    </div>
                  ))}

                  <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginTop: 6 }}>
                    <input
                      className="input-field"
                      placeholder="Write a comment..."
                      value={commentInputs[post.id] || ''}
                      onChange={e => setCommentInputs(prev => ({ ...prev, [post.id]: e.target.value }))}
                      onKeyDown={e => e.key === 'Enter' && handleComment(post.id)}
                      style={{ fontSize: 13, padding: '7px 10px', flex: 1 }}
                    />
                    <button
                      className="btn btn-primary"
                      onClick={() => handleComment(post.id)}
                      disabled={!(commentInputs[post.id] || '').trim() || postingComment[post.id]}
                      style={{ padding: '7px 10px', fontSize: 12 }}
                    >
                      <Send size={12} />
                    </button>
                  </div>
                </div>
              )}
            </div>
          ))}

          {hasMore && (
            <div style={{ padding: 16, textAlign: 'center' }}>
              <button className="btn btn-ghost" onClick={() => fetchPosts(page + 1)} disabled={loadingMore} style={{ fontSize: 13 }}>
                {loadingMore ? 'Loading...' : 'Load more'}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
