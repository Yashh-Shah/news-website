from rest_framework import serializers
from .models import FeedSource, ScrapedArticle, GeneratedArticle, Advertisement, SavedArticle, UserTopicFollow, AdvertiserProfile

class FeedSourceSerializer(serializers.ModelSerializer):
    class Meta:
        model = FeedSource
        fields = '__all__'

class AdvertisementSerializer(serializers.ModelSerializer):
    advertiser_name = serializers.CharField(source='advertiser.username', read_only=True, default='')

    class Meta:
        model = Advertisement
        fields = '__all__'

class AdvertiserProfileSerializer(serializers.ModelSerializer):
    username = serializers.CharField(source='user.username', read_only=True)
    email = serializers.CharField(source='user.email', read_only=True)

    class Meta:
        model = AdvertiserProfile
        fields = ['id', 'user', 'username', 'email', 'phone_number', 'is_phone_verified', 'identity_code', 'created_at']

class ScrapedArticleSerializer(serializers.ModelSerializer):
    source_name = serializers.CharField(source='source.name', read_only=True)
    source_category = serializers.CharField(source='source.category', read_only=True)
    source_credibility = serializers.CharField(source='source.credibility_tier', read_only=True)
    source_region = serializers.CharField(source='source.region_name', read_only=True)

    trust_signal = serializers.SerializerMethodField()
    trust_reason = serializers.SerializerMethodField()
    reading_time_minutes = serializers.SerializerMethodField()
    reading_complexity = serializers.SerializerMethodField()

    class Meta:
        model = ScrapedArticle
        fields = [
            'id', 'source', 'source_name', 'source_category', 'source_credibility', 'source_region',
            'title', 'url', 'summary', 'content', 'published_date', 'author',
            'relevance_score', 'clickbait_score', 'image_url', 'created_at',
            'detected_language', 'translated_title_en', 'headline_sentiment',
            'trust_signal', 'trust_reason', 'reading_time_minutes', 'reading_complexity'
        ]

    def get_trust_signal(self, obj):
        tier = getattr(obj.source, 'credibility_tier', 'unverified')
        cb = getattr(obj, 'clickbait_score', 0.0) or 0.0

        if cb >= 0.5:
            return 'use_caution'
        if tier == 'verified' and cb < 0.4:
            return 'trusted'
        if tier == 'regional':
            return 'trusted'
        return 'unverified_source'

    def get_trust_reason(self, obj):
        tier = getattr(obj.source, 'credibility_tier', 'unverified')
        cb = getattr(obj, 'clickbait_score', 0.0) or 0.0
        src_name = getattr(obj.source, 'name', 'Publisher')

        if cb >= 0.5:
            return f"High sensationalism score ({cb:.2f}) detected in headline."
        if tier == 'verified':
            return f"Verified news outlet ({src_name}) with low clickbait score ({cb:.2f})."
        if tier == 'regional':
            return f"Regional publisher ({src_name})."
        return f"Unverified source ({src_name}) with headline score {cb:.2f}."

    def get_reading_time_minutes(self, obj):
        text = f"{obj.title or ''} {obj.summary or ''} {obj.content or ''}"
        words = len(text.split())
        return max(1, round(words / 200))

    def get_reading_complexity(self, obj):
        text = f"{obj.title or ''} {obj.summary or ''} {obj.content or ''}"
        words = text.split()
        sentences = [s for s in text.split('.') if s.strip()]
        if not sentences or not words:
            return 'Accessible'
        avg_len = len(words) / len(sentences)
        if avg_len > 20:
            return 'Complex'
        if avg_len > 12:
            return 'Moderate'
        return 'Accessible'

class GeneratedArticleSerializer(serializers.ModelSerializer):
    sources_details = ScrapedArticleSerializer(source='sources', many=True, read_only=True)
    created_by_username = serializers.CharField(source='created_by.username', read_only=True, default='Public Synthesis')
    source_diversity = serializers.SerializerMethodField()
    diversity_label = serializers.SerializerMethodField()
    is_single_source = serializers.SerializerMethodField()

    class Meta:
        model = GeneratedArticle
        fields = [
            'id', 'created_by', 'created_by_username', 'topic', 'headline', 'content', 'summary', 'key_points',
            'implications', 'model_name', 'prompt_template_summary', 'created_at',
            'sources', 'sources_details', 'source_diversity', 'diversity_label', 'is_single_source'
        ]
        extra_kwargs = {
            'sources': {'write_only': True}
        }

    def get_source_diversity(self, obj):
        sources = obj.sources.all()
        publishers = set(s.source.name for s in sources if s.source)
        return len(publishers)

    def get_is_single_source(self, obj):
        return self.get_source_diversity(obj) <= 1

    def get_diversity_label(self, obj):
        count = self.get_source_diversity(obj)
        if count <= 1:
            return 'Single-Source Synthesis'
        return f'Cross-Verified Across {count} Outlets'

from .models import SavedArticle, UserTopicFollow

class SavedArticleSerializer(serializers.ModelSerializer):
    article_details = ScrapedArticleSerializer(source='article', read_only=True)

    class Meta:
        model = SavedArticle
        fields = ['id', 'user', 'article', 'article_details', 'created_at']

class UserTopicFollowSerializer(serializers.ModelSerializer):
    class Meta:
        model = UserTopicFollow
        fields = ['id', 'user', 'category', 'created_at']
