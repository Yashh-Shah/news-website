import os
import django
import sys

sys.path.append(os.path.dirname(os.path.abspath(__file__)))
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings')
os.environ.setdefault('SECRET_KEY', 'local-seed-key-for-database-initialization')
django.setup()

from api.models import FeedSource, ScrapedArticle
from django.utils import timezone

def seed_news():
    print("[Seed Script] Seeding Indian & Global Regional Dispatches with Language Support...")

    # 1. Create Feed Sources
    sources_data = [
        {"name": "NDTV Delhi Bureau", "url": "https://feeds.feedburner.com/ndtvnews-cities-news", "category": "India", "region_name": "Delhi NCR", "country": "IN", "is_local": True},
        {"name": "Times of India Mumbai", "url": "https://timesofindia.indiatimes.com/rssfeeds/-2128838597.cms", "category": "India", "region_name": "Mumbai", "country": "IN", "is_local": True},
        {"name": "BBC Sports India", "url": "http://feeds.bbci.co.uk/sport/rss.xml", "category": "Sports", "region_name": "Global", "country": "IN", "is_local": False},
        {"name": "ESPN Cricket Desk", "url": "https://www.espncricinfo.com/rss/content/story/feeds/6.xml", "category": "Sports", "region_name": "India", "country": "IN", "is_local": False},
        {"name": "TechCrunch India", "url": "https://techcrunch.com/feed/", "category": "Technology", "region_name": "Global", "country": "IN", "is_local": False},
        {"name": "Gulf News Dubai", "url": "https://gulfnews.com/rss/uae", "category": "World", "region_name": "Dubai", "country": "AE", "is_local": True},
        {"name": "NDTV Khabar Hindi", "url": "https://khabar.ndtv.com/rss/india-news", "category": "India", "region_name": "India", "country": "IN", "is_local": False},
        {"name": "BBC News Hindi", "url": "https://feeds.bbci.co.uk/hindi/rss.xml", "category": "World", "region_name": "India", "country": "IN", "is_local": False},
    ]

    sources_map = {}
    for s_data in sources_data:
        src, _ = FeedSource.objects.get_or_create(
            url=s_data['url'],
            defaults={
                'name': s_data['name'],
                'category': s_data['category'],
                'region_name': s_data['region_name'],
                'country': s_data['country'],
                'is_local': s_data['is_local']
            }
        )
        sources_map[s_data['name']] = src

    # Fix existing Dubai articles to point to Gulf News Dubai
    gulf_src = sources_map.get("Gulf News Dubai")
    if gulf_src:
        ScrapedArticle.objects.filter(city="Dubai").update(source=gulf_src)

    # 2. Add Dispatches for Delhi, Mumbai, Sports, Tech, NY, London, Tokyo, Sydney, Dubai & Hindi News
    dispatches = [
        # Delhi
        {
            "title": "Delhi Metro Expands Line 8 to IGI Airport Terminal 1; New Express Rail Link Opened",
            "summary": "Delhi Metro Rail Corporation (DMRC) inaugurates the expanded high-speed corridor connecting Central Delhi directly to Terminal 1, reducing commute times to 22 minutes.",
            "url": "https://ndtv.com/delhi/delhi-metro-expands-line-8-igi-airport",
            "source": sources_map.get("NDTV Delhi Bureau"),
            "city": "Delhi",
            "state": "Delhi NCR",
            "country": "IN",
            "detected_language": "English",
            "image_url": "https://images.unsplash.com/photo-1524492412937-b28074a5d7da?w=800&auto=format&fit=crop",
            "relevance_score": 0.96,
            "headline_sentiment": "Positive"
        },
        {
            "title": "Delhi Climate Initiative Launches Solar Canopy Project Across 150 Government Schools",
            "summary": "Delhi Chief Minister launches the Clean Energy Schools program, installing 45 MW rooftop solar panels across North and South Delhi districts.",
            "url": "https://ndtv.com/delhi/delhi-climate-initiative-solar-schools",
            "source": sources_map.get("NDTV Delhi Bureau"),
            "city": "Delhi",
            "state": "Delhi NCR",
            "country": "IN",
            "detected_language": "English",
            "image_url": "https://images.unsplash.com/photo-1509391365360-2e959784a276?w=800&auto=format&fit=crop",
            "relevance_score": 0.94,
            "headline_sentiment": "Positive"
        },

        # Mumbai
        {
            "title": "Mumbai Coastal Road Project Phase 2 Achieves 90% Completion Ahead of Monsoon",
            "summary": "BMC officials report that the twin undersea tunnels connecting Nariman Point to Bandra-Worli Sea Link are now ready for final asphalt resurfacing.",
            "url": "https://timesofindia.com/mumbai/mumbai-coastal-road-phase-2-completion",
            "source": sources_map.get("Times of India Mumbai"),
            "city": "Mumbai",
            "state": "Maharashtra",
            "country": "IN",
            "detected_language": "English",
            "image_url": "https://images.unsplash.com/photo-1570168007204-dfb528c6958f?w=800&auto=format&fit=crop",
            "relevance_score": 0.95,
            "headline_sentiment": "Positive"
        },

        # Hindi News Dispatches
        {
            "title": "नई दिल्ली में जी20 शिखर सम्मेलन की तैयारियों को लेकर उच्चस्तरीय बैठक संपन्न",
            "summary": "प्रधानमंत्री कार्यालय ने नई दिल्ली में आगामी अंतरराष्ट्रीय शिखर सम्मेलन की इंफ्रास्ट्रक्चर और सुरक्षा तैयारियों की समीक्षा की।",
            "url": "https://khabar.ndtv.com/news/india/g20-high-level-meeting-delhi-2026",
            "source": sources_map.get("NDTV Khabar Hindi"),
            "city": "Delhi",
            "state": "Delhi NCR",
            "country": "IN",
            "detected_language": "Hindi",
            "image_url": "https://images.unsplash.com/photo-1532375810709-75b1da00537c?w=800&auto=format&fit=crop",
            "relevance_score": 0.97,
            "headline_sentiment": "Breaking"
        },
        {
            "title": "भारतीय क्रिकेट टीम ने टी20 विश्व कप में ऑस्ट्रेलिया को हराकर सेमीफाइनल में प्रवेश किया",
            "summary": "रोहित शर्मा और बुमराह के शानदार प्रदर्शन की बदौलत भारत ने आखिरी ओवर में रोमांचक जीत हासिल की।",
            "url": "https://bbc.com/hindi/sports-cricket-india-t20-victory",
            "source": sources_map.get("BBC News Hindi"),
            "city": "Mumbai",
            "state": "Maharashtra",
            "country": "IN",
            "detected_language": "Hindi",
            "image_url": "https://images.unsplash.com/photo-1531415074968-036ba1b575da?w=800&auto=format&fit=crop",
            "relevance_score": 0.98,
            "headline_sentiment": "Positive"
        },
        {
            "title": "भारतीय अंतरिक्ष अनुसंधान संगठन (ISRO) ने नया नेविगेशन उपग्रह सफलतापूर्वक प्रक्षेपित किया",
            "summary": "श्रीहरिकोटा स्थित सतीश धवन अंतरिक्ष केंद्र से पीएसएलवी रॉकेट ने अपने 61वें मिशन में उपग्रह को कक्षा में स्थापित किया।",
            "url": "https://khabar.ndtv.com/news/isro-satellite-launch-2026",
            "source": sources_map.get("NDTV Khabar Hindi"),
            "city": "Bengaluru",
            "state": "Karnataka",
            "country": "IN",
            "detected_language": "Hindi",
            "image_url": "https://images.unsplash.com/photo-1517976487492-5750f3195933?w=800&auto=format&fit=crop",
            "relevance_score": 0.96,
            "headline_sentiment": "Positive"
        },

        # Sports & Cricket
        {
            "title": "India Clinches Thrilling T20 Victory Against Australia in Final Over Drama",
            "summary": "Jasprit Bumrah delivers a masterclass 19th over, defending 12 runs to secure India's series win in Melbourne in front of 85,000 spectators.",
            "url": "https://espncricinfo.com/india-vs-australia-t20-final-over",
            "source": sources_map.get("ESPN Cricket Desk"),
            "city": "Melbourne",
            "state": "Victoria",
            "country": "AU",
            "detected_language": "English",
            "image_url": "https://images.unsplash.com/photo-1531415074968-036ba1b575da?w=800&auto=format&fit=crop",
            "relevance_score": 0.98,
            "headline_sentiment": "Breaking"
        },

        # Dubai
        {
            "title": "Dubai Unveils 3D-Printed Clean Energy Innovation Hub at DIFC",
            "summary": "Dubai Future Foundation opens the world's largest zero-emission commercial building using sustainable recycled materials.",
            "url": "https://gulfnews.com/dubai-clean-energy-hub-difc-2026",
            "source": sources_map.get("Gulf News Dubai"),
            "city": "Dubai",
            "state": "Dubai",
            "country": "AE",
            "detected_language": "English",
            "image_url": "https://images.unsplash.com/photo-1512453979798-5ea266f8880c?w=800&auto=format&fit=crop",
            "relevance_score": 0.94,
            "headline_sentiment": "Positive"
        }
    ]

    count = 0
    for d in dispatches:
        art, created = ScrapedArticle.objects.get_or_create(
            url=d['url'],
            defaults={
                'title': d['title'],
                'summary': d['summary'],
                'content': d['summary'],
                'source': d['source'],
                'city': d['city'],
                'state': d['state'],
                'country': d['country'],
                'detected_language': d.get('detected_language', 'English'),
                'image_url': d['image_url'],
                'relevance_score': d['relevance_score'],
                'headline_sentiment': d['headline_sentiment'],
                'published_date': timezone.now()
            }
        )
        if created:
            count += 1

    print(f"[Seed Script] Successfully seeded {count} new location, language, and category dispatches!")

if __name__ == '__main__':
    seed_news()
