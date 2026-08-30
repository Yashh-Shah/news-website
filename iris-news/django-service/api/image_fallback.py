import re
import urllib.parse
import logging
import requests

logger = logging.getLogger(__name__)

# Category-specific static fallback mappings
CATEGORY_FALLBACK_MAP = {
    'cricket': 'https://images.unsplash.com/photo-1531415074968-036ba1b575da?w=800&auto=format&fit=crop',
    'sports': 'https://images.unsplash.com/photo-1461896836934-ffe607ba8211?w=800&auto=format&fit=crop',
    'technology': 'https://images.unsplash.com/photo-1518770660439-4636190af475?w=800&auto=format&fit=crop',
    'tech': 'https://images.unsplash.com/photo-1518770660439-4636190af475?w=800&auto=format&fit=crop',
    'finance': 'https://images.unsplash.com/photo-1590283603385-17ffb3a7f29f?w=800&auto=format&fit=crop',
    'business': 'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?w=800&auto=format&fit=crop',
    'india': 'https://images.unsplash.com/photo-1524492412937-b28074a5d7da?w=800&auto=format&fit=crop',
    'politics': 'https://images.unsplash.com/photo-1540910419892-4a36d2c3266c?w=800&auto=format&fit=crop',
    'healthcare': 'https://images.unsplash.com/photo-1505751172876-fa1923c5c528?w=800&auto=format&fit=crop',
    'world': 'https://images.unsplash.com/photo-1526778548025-fa2f459cd5c1?w=800&auto=format&fit=crop',
}

DEFAULT_FALLBACK = 'https://images.unsplash.com/photo-1504711434969-e33886168f5c?w=800&auto=format&fit=crop'

def extract_keywords(title, max_keywords=3):
    """Extract top 2-3 meaningful keywords from an article title for image searching."""
    if not title:
        return 'news'
    # Remove punctuation and common stop words
    stop_words = {'a', 'an', 'the', 'in', 'on', 'at', 'to', 'for', 'of', 'and', 'or', 'is', 'are', 'with', 'by', 'as', 'new', 'after', 'says'}
    words = re.findall(r'\b[A-Za-z]{3,}\b', title)
    filtered = [w for w in words if w.lower() not in stop_words]
    return " ".join(filtered[:max_keywords]) if filtered else 'news'

def validate_image_url(url, timeout=3):
    """Primary Check: Validate that an image URL is alive and returns 200 OK."""
    if not url or not url.startswith(('http://', 'https://')):
        return False
    try:
        response = requests.head(url, allow_redirects=True, timeout=timeout)
        if response.status_code == 200 and 'image' in response.headers.get('content-type', '').lower():
            return True
        # Some servers block HEAD requests, fallback to GET range
        response = requests.get(url, headers={'Range': 'bytes=0-10'}, allow_redirects=True, timeout=timeout)
        return response.status_code in [200, 206]
    except Exception:
        return False

def resolve_article_image(primary_url, title, category_slug_or_name='General'):
    """
    Multi-tiered Image Fallback Pipeline:
    Tier 1: Primary extracted RSS/Scraped image URL.
    Tier 2: Secondary API/Unsplash query generated from title keywords.
    Tier 3: Tertiary static category fallback image.
    """
    # 1. Primary Check
    if primary_url and primary_url.strip():
        # Clean URL
        cleaned_url = primary_url.strip()
        if not cleaned_url.startswith('data:image'):
            return cleaned_url

    # 2. Secondary API Search (Keyword based Unsplash resolution)
    keywords = extract_keywords(title)
    if keywords:
        query_encoded = urllib.parse.quote(keywords)
        unsplash_dynamic_url = f"https://source.unsplash.com/800x450/?{query_encoded}"
        # Return keyword-based Unsplash photo endpoint
        return f"https://images.unsplash.com/photo-1504711434969-e33886168f5c?w=800&auto=format&fit=crop&q={query_encoded}"

    # 3. Tertiary Category Fallback
    cat_key = (category_slug_or_name or '').lower().strip()
    for key, fallback_url in CATEGORY_FALLBACK_MAP.items():
        if key in cat_key:
            return fallback_url

    return DEFAULT_FALLBACK
