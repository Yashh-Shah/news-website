from django.core.management.base import BaseCommand
from api.models import FeedSource

class Command(BaseCommand):
    help = 'Seeds initial active RSS feed sources for technology, finance, and healthcare.'

    def handle(self, *args, **options):
        default_sources = [
            # Technology
            {
                "name": "TechCrunch",
                "url": "https://techcrunch.com/feed/",
                "category": "Technology",
                "active": True
            },
            {
                "name": "Wired Tech",
                "url": "https://www.wired.com/feed/rss",
                "category": "Technology",
                "active": True
            },
            # Finance
            {
                "name": "CNBC Finance",
                "url": "https://www.cnbc.com/id/10000664/device/rss/rss.html",
                "category": "Finance",
                "active": True
            },
            # Healthcare
            {
                "name": "CNBC Healthcare",
                "url": "https://www.cnbc.com/id/100003114/device/rss/rss.html",
                "category": "Healthcare",
                "active": True
            }
        ]

        created_count = 0
        for src in default_sources:
            obj, created = FeedSource.objects.get_or_create(
                url=src["url"],
                defaults={
                    "name": src["name"],
                    "category": src["category"],
                    "active": src["active"]
                }
            )
            if created:
                created_count += 1
                self.stdout.write(self.style.SUCCESS(f"Added source: {src['name']}"))
            else:
                self.stdout.write(f"Source already exists: {src['name']}")

        self.stdout.write(self.style.SUCCESS(f"Seeding completed. Added {created_count} sources."))
