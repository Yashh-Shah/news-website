// Category keyword lists for relevance scoring
const CATEGORY_KEYWORDS = {
  technology: ['tech', 'ai', 'artificial intelligence', 'software', 'google', 'apple', 'microsoft', 'nvidia', 'gpu', 'chip', 'robot', 'cybersecurity', 'cloud', 'developer', 'startup'],
  finance: ['finance', 'market', 'stock', 'nasdaq', 'inflation', 'fed', 'rate', 'revenue', 'economy', 'crypto', 'bitcoin', 'investment', 'trade', 'banking'],
  healthcare: ['health', 'medical', 'fda', 'clinical', 'vaccine', 'cancer', 'drug', 'therapy', 'biotech', 'hospital', 'disease', 'wellness', 'science'],
  world: ['world', 'global', 'summit', 'treaty', 'diplomacy', 'nations', 'election', 'minister', 'government'],
  business: ['business', 'company', 'ceo', 'merger', 'acquisition', 'earnings', 'quarterly', 'industry', 'corp']
};

// Sensationalist clickbait phrases
const CLICKBAIT_PHRASES = [
  "you won't believe", "you wont believe", "shocking", "mind-blowing", "mind blowing",
  "secret to", "this is why", "here's why", "heres why", "what happens when",
  "reasons why", "the truth about", "must see", "incredible", "top 10", "top 5",
  "changed everything", "will leave you", "blow your mind", "will shock you"
];

// Clickbait words / superlatives
const SENSATIONAL_WORDS = [
  'unbelievable', 'insane', 'miracle', 'devastating', 'jaw-dropping', 'explosive',
  'mind-boggling', 'stunning', 'bizarre', 'shocking', 'epic', 'terrifying'
];

function calculateClickbaitScore(title) {
  if (!title || typeof title !== 'string') return 0.0;
  let score = 0.0;
  const lowerTitle = title.toLowerCase();

  const words = title.split(/\s+/).filter(w => w.length > 2);
  if (words.length > 0) {
    const uppercaseWords = words.filter(w => w === w.toUpperCase() && /[A-Z]/.test(w));
    const uppercaseRatio = uppercaseWords.length / words.length;
    if (uppercaseRatio > 0.35) score += 0.35;
    else if (uppercaseRatio > 0.2) score += 0.2;
  }

  if (/!{2,}|\?{2,}|!\?|\?!/.test(title)) {
    score += 0.3;
  } else if (/!|\?/.test(title) && title.endsWith('!')) {
    score += 0.15;
  }

  for (const phrase of CLICKBAIT_PHRASES) {
    if (lowerTitle.includes(phrase)) {
      score += 0.35;
      break;
    }
  }

  let sensationalMatchCount = 0;
  for (const word of SENSATIONAL_WORDS) {
    const regex = new RegExp(`\\b${word}\\b`, 'i');
    if (regex.test(lowerTitle)) {
      sensationalMatchCount++;
    }
  }
  if (sensationalMatchCount > 0) {
    score += Math.min(sensationalMatchCount * 0.15, 0.3);
  }

  return parseFloat(Math.min(Math.max(score, 0.0), 1.0).toFixed(2));
}

/**
 * Relevance scoring helper
 */
function calculateRelevanceScore(title, summary, category) {
  const catKey = (category || 'technology').toLowerCase();
  const keywords = CATEGORY_KEYWORDS[catKey] || CATEGORY_KEYWORDS.technology;

  const textToSearch = `${title || ''} ${summary || ''}`.toLowerCase();
  let matches = 0;

  keywords.forEach(keyword => {
    const regex = new RegExp(`\\b${keyword}\\b`, 'gi');
    const count = (textToSearch.match(regex) || []).length;
    matches += count;
  });

  return parseFloat((1.0 + matches * 0.5).toFixed(2));
}

module.exports = {
  calculateClickbaitScore,
  calculateRelevanceScore
};
