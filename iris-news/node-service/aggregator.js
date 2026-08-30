const axios = require('axios');
const Parser = require('rss-parser');
const { calculateClickbaitScore, calculateRelevanceScore } = require('./scoring');
const { processMultilingualArticle } = require('./translator');

const DJANGO_API_URL = process.env.DJANGO_API_URL || 'http://127.0.0.1:8000/api';
const NEWS_API_KEY = process.env.NEWS_API_KEY || '';

const parser = new Parser({
  customFields: {
    item: [
      ['media:content', 'media'],
      ['content:encoded', 'contentEncoded']
    ]
  }
});

// Clean SVG graphic placeholder generator
function getCategorySvgPlaceholder(category, title) {
  const cat = (category || 'General').toUpperCase();
  const initial = (title || 'NEWS')[0].toUpperCase();
  const bgColors = {
    TECHNOLOGY: '%23181818',
    FINANCE: '%23141e14',
    HEALTHCARE: '%231a1420',
    WORLD: '%23101820',
    BUSINESS: '%23201a14'
  };
  const bg = bgColors[cat] || '%23181818';

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="340" viewBox="0 0 600 340">
    <rect width="600" height="340" fill="${bg}"/>
    <line x1="40" y1="40" x2="560" y2="40" stroke="%23333333" stroke-width="2"/>
    <text x="50%" y="45%" dominant-baseline="middle" text-anchor="middle" fill="%23444444" font-family="serif" font-size="72" font-weight="bold">${initial}</text>
    <text x="50%" y="75%" dominant-baseline="middle" text-anchor="middle" fill="%23c8a04a" font-family="monospace" font-size="14" letter-spacing="4">${cat} DISPATCH</text>
    <line x1="40" y1="300" x2="560" y2="300" stroke="%23333333" stroke-width="2"/>
  </svg>`;
  
  return `data:image/svg+xml;utf8,${svg.replace(/\n/g, '').replace(/\s+/g, ' ')}`;
}

function extractImageUrl(item, category) {
  if (item.media && item.media.$ && item.media.$.url) return item.media.$.url;
  
  if (item.enclosure && item.enclosure.url && item.enclosure.type && item.enclosure.type.startsWith('image/')) {
    return item.enclosure.url;
  }
  if (item.enclosure && item.enclosure.url) return item.enclosure.url;

  const searchHtml = `${item.contentEncoded || ''} ${item.content || ''} ${item.summary || ''}`.trim();
  if (searchHtml) {
    const ogMatch = searchHtml.match(/property=["']og:image["']\s+content=["']([^"']+)["']/i) ||
                    searchHtml.match(/content=["']([^"']+)["']\s+property=["']og:image["']/i) ||
                    searchHtml.match(/name=["']twitter:image["']\s+content=["']([^"']+)["']/i);
    if (ogMatch && ogMatch[1]) return ogMatch[1];

    const imgMatch = searchHtml.match(/<img[^>]+src=["']([^"']+)["']/i);
    if (imgMatch && imgMatch[1] && !imgMatch[1].endsWith('.gif')) return imgMatch[1];
  }

  return getCategorySvgPlaceholder(category, item.title);
}

async function runAggregation() {
  console.log(`[Aggregator] Starting aggregation run at ${new Date().toISOString()}`);

  let sources = [];
  try {
    const response = await axios.get(`${DJANGO_API_URL}/sources/`);
    sources = response.data;
  } catch (err) {
    console.error('[Aggregator] Failed to fetch sources from Django:', err.message);
    throw new Error(`Django service unreachable at ${DJANGO_API_URL}`);
  }

  const activeSources = sources.filter(s => s.active);
  console.log(`[Aggregator] Found ${activeSources.length} active sources to process.`);

  let totalProcessed = 0;
  let totalAdded = 0;
  const summary = [];

  for (const source of activeSources) {
    console.log(`[Aggregator] Processing feed: ${source.name} (${source.url})`);
    try {
      const feed = await parser.parseURL(source.url);
      let sourceAdded = 0;
      const items = feed.items.slice(0, 15);

      for (const item of items) {
        const title = item.title;
        const url = item.link;
        if (!title || !url) continue;

        const summaryText = item.summary || item.contentSnippet || '';
        const fullContent = item.contentEncoded || item.content || summaryText;
        const publishedDate = item.pubDate ? new Date(item.pubDate).toISOString() : new Date().toISOString();
        const author = item.creator || item.author || 'Unknown';

        const relevanceScore = calculateRelevanceScore(title, summaryText, source.category);
        const clickbaitScore = calculateClickbaitScore(title);
        const imageUrl = extractImageUrl(item, source.category);

        const langResult = await processMultilingualArticle(title, summaryText, fullContent, source.language || 'Auto-Detect');

        const articlePayload = {
          source: source.id,
          title: langResult.translated_title_en || title,
          url,
          summary: (langResult.translated_summary_en || summaryText).substring(0, 1000),
          content: fullContent,
          published_date: publishedDate,
          author,
          relevance_score: relevanceScore,
          clickbait_score: clickbaitScore,
          image_url: imageUrl,
          detected_language: langResult.detected_language || 'English',
          translated_title_en: langResult.translated_title_en || title,
          headline_sentiment: langResult.sentiment || 'Neutral'
        };

        try {
          await axios.post(`${DJANGO_API_URL}/articles/`, articlePayload);
          sourceAdded++;
          totalAdded++;
        } catch (postErr) {
          if (postErr.response && postErr.response.status === 400) {
            // Already exists in DB - skip
          } else {
            console.error(`[Aggregator] Django error for "${title}":`, postErr.response?.data || postErr.message);
          }
        }
        totalProcessed++;
      }

      summary.push({
        sourceName: source.name,
        sourceId: source.id,
        status: 'success',
        itemsParsed: items.length,
        newArticlesSaved: sourceAdded
      });

    } catch (feedErr) {
      console.error(`[Aggregator] Error processing feed ${source.name}:`, feedErr.message);
      summary.push({
        sourceName: source.name,
        sourceId: source.id,
        status: 'failed',
        error: feedErr.message
      });
    }
  }

  if (NEWS_API_KEY) {
    console.log('[Aggregator] Fetching top headlines from NewsAPI.org...');
    try {
      const newsApiRes = await axios.get(`https://newsapi.org/v2/top-headlines?country=us&pageSize=20&apiKey=${NEWS_API_KEY}`);
      if (newsApiRes.data && newsApiRes.data.articles) {
        let newsApiAdded = 0;
        const newsApiSource = activeSources.find(s => s.name.toLowerCase().includes('newsapi')) || activeSources[0];
        
        if (newsApiSource) {
          for (const art of newsApiRes.data.articles) {
            if (!art.title || !art.url) continue;
            const clickbaitScore = calculateClickbaitScore(art.title);
            const relevanceScore = calculateRelevanceScore(art.title, art.description || '', 'General');

            const payload = {
              source: newsApiSource.id,
              title: art.title,
              url: art.url,
              summary: (art.description || '').substring(0, 1000),
              content: art.content || art.description || '',
              published_date: art.publishedAt || new Date().toISOString(),
              author: art.author || art.source?.name || 'NewsAPI',
              relevance_score: relevanceScore,
              clickbait_score: clickbaitScore,
              image_url: art.urlToImage || null
            };

            try {
              await axios.post(`${DJANGO_API_URL}/articles/`, payload);
              newsApiAdded++;
              totalAdded++;
            } catch (err) { /* duplicate ignore */ }
            totalProcessed++;
          }
          summary.push({
            sourceName: 'NewsAPI.org',
            status: 'success',
            itemsParsed: newsApiRes.data.articles.length,
            newArticlesSaved: newsApiAdded
          });
        }
      }
    } catch (newsErr) {
      console.error('[Aggregator] NewsAPI.org failed:', newsErr.message);
      summary.push({
        sourceName: 'NewsAPI.org',
        status: 'failed',
        error: newsErr.message
      });
    }
  }

  return {
    message: 'Aggregation workflow completed',
    totalProcessed,
    totalAdded,
    details: summary
  };
}

module.exports = {
  runAggregation
};
