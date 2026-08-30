import os
import django
import sys

sys.path.append(os.path.dirname(os.path.abspath(__file__)))
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings')
os.environ.setdefault('SECRET_KEY', 'local-seed-key-for-database-initialization')
django.setup()

from api.models import FeedSource, ScrapedArticle
from django.utils import timezone

def seed_multilingual():
    print("[Multilingual Seed] Seeding Indian & Global International Language News Dispatches...")

    # Create Language Feed Sources
    sources_data = [
        {"name": "NDTV Khabar Hindi", "url": "https://khabar.ndtv.com/rss/india-news", "language": "Hindi", "country": "IN"},
        {"name": "Dinamalar Tamil", "url": "https://www.dinamalar.com/rss/", "language": "Tamil", "country": "IN"},
        {"name": "Eenadu Telugu", "url": "https://www.eenadu.net/rss/news", "language": "Telugu", "country": "IN"},
        {"name": "Manorama Malayalam", "url": "https://www.manoramaonline.com/rss/news", "language": "Malayalam", "country": "IN"},
        {"name": "Prajavani Kannada", "url": "https://www.prajavani.net/rss.xml", "language": "Kannada", "country": "IN"},
        {"name": "Anandabazar Bengali", "url": "https://www.anandabazar.com/rss", "language": "Bengali", "country": "IN"},
        {"name": "Loksatta Marathi", "url": "https://www.loksatta.com/feed/", "language": "Marathi", "country": "IN"},
        {"name": "Divya Bhaskar Gujarati", "url": "https://www.divyabhaskar.co.in/rss", "language": "Gujarati", "country": "IN"},
        # International Sources
        {"name": "Le Monde Paris", "url": "https://www.lemonde.fr/rss/une.xml", "language": "French", "country": "FR"},
        {"name": "NHK World Japan", "url": "https://www3.nhk.or.jp/rss/news/cat0.xml", "language": "Japanese", "country": "JP"},
        {"name": "Der Spiegel Berlin", "url": "https://www.spiegel.de/schlagzeilen/tops/index.rss", "language": "German", "country": "DE"},
        {"name": "El País Madrid", "url": "https://feeds.elpais.com/mrss-s/pages/ep/site/elpais.com/portada", "language": "Spanish", "country": "ES"},
        {"name": "Al Jazeera Arabic", "url": "https://www.aljazeera.net/aljazeerarss/a1e662a4-22b6-4a4a-ae70-f17e6b745b46/66666666-6666-6666-6666-666666666666", "language": "Arabic", "country": "AE"}
    ]

    src_map = {}
    for s in sources_data:
        src, _ = FeedSource.objects.get_or_create(
            url=s['url'],
            defaults={
                'name': s['name'],
                'category': 'World' if s['country'] != 'IN' else 'India',
                'region_name': s['country'],
                'country': s['country'],
                'is_local': False
            }
        )
        src_map[s['language']] = src

    dispatches = [
        # Hindi
        {
            "title": "नई दिल्ली में जी20 शिखर सम्मेलन की तैयारियों को लेकर उच्चस्तरीय बैठक संपन्न",
            "summary": "प्रधानमंत्री कार्यालय ने नई दिल्ली में आगामी अंतरराष्ट्रीय शिखर सम्मेलन की इंफ्राструкचर और सुरक्षा तैयारियों की समीक्षा की।",
            "url": "https://khabar.ndtv.com/news/india/g20-hindi-2026",
            "source": src_map.get("Hindi"),
            "language": "Hindi",
            "city": "Delhi",
            "country": "IN",
            "image_url": "https://images.unsplash.com/photo-1532375810709-75b1da00537c?w=800&auto=format&fit=crop"
        },
        # Tamil
        {
            "title": "சென்னையில் புதிய மெட்ரோ ரயில் வழித்தட திறப்பு: போக்குவரத்து நெரிசல் குறையும்",
            "summary": "சென்னையின் முக்கிய வழித்தடங்களை இணைக்கும் 26 கி.மீ நீள புதிய மெட்ரோ ரயில் சேவையை முதலமைச்சர் தொடங்கி வைத்தார்.",
            "url": "https://dinamalar.com/chennai-metro-expansion-2026",
            "source": src_map.get("Tamil"),
            "language": "Tamil",
            "city": "Chennai",
            "country": "IN",
            "image_url": "https://images.unsplash.com/photo-1582510003544-4d00b7f74220?w=800&auto=format&fit=crop"
        },
        # Telugu
        {
            "title": "హైదరాబాద్ ఐటీ కారిడార్‌లో కొత్త గ్రీన్ ఎనర్జీ ప్రాజెక్ట్ ప్రారంభం",
            "summary": "తెలంగాణ ప్రభుత్వం ఐటీ హబ్ సైబరాబాద్‌లో 50 మెగావాట్ల సోలార్ పవర్ ప్రాజెక్ట్‌ను విజయవంతంగా ప్రారంభించింది.",
            "url": "https://eenadu.net/hyderabad-it-green-energy-2026",
            "source": src_map.get("Telugu"),
            "language": "Telugu",
            "city": "Hyderabad",
            "country": "IN",
            "image_url": "https://images.unsplash.com/photo-1605007493699-af65834f8a00?w=800&auto=format&fit=crop"
        },
        # Malayalam
        {
            "title": "കൊച്ചി മെട്രോ രണ്ടാം ഘട്ടം സമർപ്പിച്ചു: ഇൻഫോപാർക്കിലേക്ക് നേരിട്ടുള്ള ട്രെയിൻ സർവീസ് ആരംഭിച്ചു",
            "summary": "കേരള മുഖ്യമന്ത്രി കൊച്ചി മെട്രോയുടെ പുതിയ ലൈൻ ഉദ്ഘാടനം ചെയ്തു, യാത്രക്കാർക്ക് ആശ്വാസം.",
            "url": "https://manoramaonline.com/kochi-metro-phase-2-2026",
            "source": src_map.get("Malayalam"),
            "language": "Malayalam",
            "city": "Kochi",
            "country": "IN",
            "image_url": "https://images.unsplash.com/photo-1602216056096-3b40cc0c9944?w=800&auto=format&fit=crop"
        },
        # Kannada
        {
            "title": "బెంగళూరు నగరంలో కొత్త నమ్మ మెట్రో లైన్ ప్రారంభం: టెక్ పార్కులకు సులభ ప్రయాణం",
            "summary": "సిల్క్ బోర్డ్ నుండి కేఆర్‌ పురం వరకు నూతన మెట్రో మార్గం ప్రారంభమైంది, వేలాది మంది ఐటీ ఉద్యోగులకు లబ్ధి.",
            "url": "https://prajavani.net/bengaluru-metro-silkboard-2026",
            "source": src_map.get("Kannada"),
            "language": "Kannada",
            "city": "Bengaluru",
            "country": "IN",
            "image_url": "https://images.unsplash.com/photo-1596176530529-78163a4f7af2?w=800&auto=format&fit=crop"
        },
        # Gujarati
        {
            "title": "અમદાવાદ-ગાંધીનગર મેટ્રો ફેઝ-2 સફળતાપૂર્વક શરૂ; ગિફ્ટ સિટી સાથે સીધું જોડાણ",
            "summary": "ગુજરાતના મુખ્યમંત્રીએ ગિફ્ટ સિટીને જોડતી હાઇ-સ્પીડ મેટ્રો રેલ સેવાનું લોકાર્પણ કર્યું, મુસાફરો માટે ખુશીના સમાચાર.",
            "url": "https://divyabhaskar.co.in/ahmedabad-gift-city-metro-2026",
            "source": src_map.get("Gujarati"),
            "language": "Gujarati",
            "city": "Ahmedabad",
            "country": "IN",
            "image_url": "https://images.unsplash.com/photo-1524492412937-b28074a5d7da?w=800&auto=format&fit=crop"
        },
        # French
        {
            "title": "Sommet Énergétique de Paris : la France investit 15 milliards d'euros dans l'hydrogène vert",
            "summary": "Le gouvernement français annonce un plan d'accélération massif pour la transition écologique des transports urbains.",
            "url": "https://lemonde.fr/energie-hydrogene-paris-2026",
            "source": src_map.get("French"),
            "language": "French",
            "city": "Paris",
            "country": "FR",
            "image_url": "https://images.unsplash.com/photo-1502602898657-3e91760cbb34?w=800&auto=format&fit=crop"
        },
        # Japanese
        {
            "title": "東京の新世代リニア新幹線、時速550キロの試運転に成功",
            "summary": "JR東海は品川-名古屋間を結ぶリニア中央新幹線の最終走行試験を完了し、2027年開業へ向けて前進した。",
            "url": "https://nhk.or.jp/japan-maglev-test-2026",
            "source": src_map.get("Japanese"),
            "language": "Japanese",
            "city": "Tokyo",
            "country": "JP",
            "image_url": "https://images.unsplash.com/photo-1503899036084-c55cdd92da26?w=800&auto=format&fit=crop"
        },
        # German
        {
            "title": "Klimakonferenz in Berlin: Deutschland beschleunigt Netzausbau für erneuerbare Energien",
            "summary": "Die Bundesregierung beschließt ein neues Gesetz zur Beschleunigung von Windkraft- und Solaranlagen im gesamten Bundesgebiet.",
            "url": "https://spiegel.de/berlin-klimakonferenz-2026",
            "source": src_map.get("German"),
            "language": "German",
            "city": "Berlin",
            "country": "DE",
            "image_url": "https://images.unsplash.com/photo-1560969184-10fe8719e047?w=800&auto=format&fit=crop"
        },
        # Spanish
        {
            "title": "España lidera la producción de energía solar fotovoltaica en la Unión Europea",
            "summary": "Las nuevas plantas solares instaladas en Andalucía y Extremadura bajan el coste de la electricidad a mínimos históricos.",
            "url": "https://elpais.com/espana-energia-solar-2026",
            "source": src_map.get("Spanish"),
            "language": "Spanish",
            "city": "Madrid",
            "country": "ES",
            "image_url": "https://images.unsplash.com/photo-1543783207-ec64e4d95325?w=800&auto=format&fit=crop"
        },
        # Arabic
        {
            "title": "دبي تطلق أسرع شبكة قطارات ذاتية القيادة في الشرق الأوسط",
            "summary": "هيئة الطرق والمواصلات في دبي تدشن المسار الأزرق لمترو دبي بطول 30 كيلومتراً لخدمة المناطق السكنية والتجارية الجديدة.",
            "url": "https://aljazeera.net/dubai-metro-blue-line-2026",
            "source": src_map.get("Arabic"),
            "language": "Arabic",
            "city": "Dubai",
            "country": "AE",
            "image_url": "https://images.unsplash.com/photo-1512453979798-5ea266f8880c?w=800&auto=format&fit=crop"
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
                'country': d['country'],
                'detected_language': d['language'],
                'image_url': d['image_url'],
                'relevance_score': 0.98,
                'headline_sentiment': 'Positive',
                'published_date': timezone.now()
            }
        )
        if created:
            count += 1

    print(f"[Multilingual Seed] Successfully seeded {count} Indian and International language dispatches!")

if __name__ == '__main__':
    seed_multilingual()
