from django.db import models
from django.contrib.auth.models import User
import uuid

# ==============================================================================
# 1. HIERARCHICAL CATEGORY SYSTEM
# ==============================================================================

class Category(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    name = models.CharField(max_length=100)
    slug = models.SlugField(max_length=120, unique=True)
    parent = models.ForeignKey(
        'self', on_delete=models.SET_NULL, null=True, blank=True, related_name='subcategories'
    )
    icon = models.CharField(max_length=50, default='newspaper', help_text="Lucide or CSS icon identifier")
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        verbose_name_plural = "Categories"
        ordering = ['name']

    def __str__(self):
        if self.parent:
            return f"{self.parent.name} → {self.name}"
        return self.name


# ==============================================================================
# 2. FEED SOURCE & CREDIBILITY MODEL
# ==============================================================================

LANGUAGE_CHOICES = [
    ('en', 'English'),
    ('hi', 'Hindi'),
    ('ta', 'Tamil'),
    ('te', 'Telugu'),
    ('bn', 'Bengali'),
    ('mr', 'Marathi'),
    ('gu', 'Gujarati'),
]

CREDIBILITY_TIER_CHOICES = [
    (1, 'Tier-1 / Primary Verified Outlet'),
    (2, 'Tier-2 / Regional Secondary Outlet'),
    (3, 'Tier-3 / Blog & User-Generated Content'),
]

class FeedSource(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    name = models.CharField(max_length=255)
    url = models.URLField(unique=True)
    category_ref = models.ForeignKey(
        Category, on_delete=models.SET_NULL, null=True, blank=True, related_name='feed_sources'
    )
    category = models.CharField(max_length=100, default='General') # Backward-compatibility flat category string
    region_name = models.CharField(max_length=100, default='Global')
    is_local = models.BooleanField(default=False)
    country = models.CharField(max_length=10, default='IN')
    language = models.CharField(max_length=10, choices=LANGUAGE_CHOICES, default='en')
    credibility_tier = models.IntegerField(choices=CREDIBILITY_TIER_CHOICES, default=2)
    active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.name} ({self.get_language_display()} | Tier {self.credibility_tier})"


# ==============================================================================
# 3. SCRAPED ARTICLE MODEL WITH BENTO & MULTILINGUAL FIELDS
# ==============================================================================

class ScrapedArticle(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    source = models.ForeignKey(FeedSource, on_delete=models.CASCADE, related_name='articles')
    category_ref = models.ForeignKey(
        Category, on_delete=models.SET_NULL, null=True, blank=True, related_name='articles'
    )
    title = models.CharField(max_length=500)
    url = models.URLField(unique=True)
    summary = models.TextField(blank=True, null=True)
    content = models.TextField(blank=True, null=True)
    published_date = models.DateTimeField()
    author = models.CharField(max_length=255, default='Unknown')
    relevance_score = models.FloatField(default=1.0)
    clickbait_score = models.FloatField(default=0.0)
    image_url = models.URLField(max_length=1000, blank=True, null=True)
    vector_embedding = models.JSONField(blank=True, null=True)
    
    # Multilingual Metadata
    detected_language = models.CharField(max_length=50, default='English')
    translated_title_en = models.CharField(max_length=500, blank=True, null=True)
    translated_summary_en = models.TextField(blank=True, null=True)
    headline_sentiment = models.CharField(max_length=50, default='Neutral')

    # Geo-Location Fields
    city = models.CharField(max_length=100, blank=True, null=True)
    state = models.CharField(max_length=100, blank=True, null=True)
    country = models.CharField(max_length=100, default='IN')
    latitude = models.FloatField(blank=True, null=True)
    longitude = models.FloatField(blank=True, null=True)

    # Bento Grid & Editorial Controls
    is_featured = models.BooleanField(default=False, help_text="Place on Bento Grid Hero")
    is_pinned = models.BooleanField(default=False, help_text="Pin to Breaking News Ticker")
    is_hidden = models.BooleanField(default=False, help_text="Soft delete / hide from feed")
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return self.title


# ==============================================================================
# 4. GENERATED & EDITORIALLY CURATED ARTICLES
# ==============================================================================

class GeneratedArticle(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    created_by = models.ForeignKey(User, on_delete=models.CASCADE, null=True, blank=True, related_name='generated_briefings')
    topic = models.CharField(max_length=255)
    headline = models.CharField(max_length=500)
    content = models.TextField() # Markdown/HTML content
    summary = models.TextField() # TL;DR
    key_points = models.JSONField(default=list)
    implications = models.TextField(blank=True, null=True)
    associated_cluster = models.CharField(max_length=255, blank=True, null=True, help_text="Topic vector grouping ID")
    model_name = models.CharField(max_length=100, default='Gemini 2.5 Flash / RAG Pipeline')
    prompt_template_summary = models.TextField(
        default='Synthesize top candidate articles, extract key arguments, identify timeline facts, and output Markdown report.'
    )
    created_at = models.DateTimeField(auto_now_add=True)
    sources = models.ManyToManyField(ScrapedArticle, related_name='synthesized_in')

    def __str__(self):
        return self.headline


# 5. ADVERTISEMENT MODEL WITH PLACEMENT ZONES & ANALYTICS

class Advertisement(models.Model):
    PLACEMENT_ZONES = [
        ('SIDEBAR_WIDGET', 'Sidebar Widget'),
        ('TOP_LEADERBOARD', 'Top Leaderboard'),
        ('INLINE_FEED', 'Inline Feed'),
        ('HERO_SIDEBAR', 'Hero Sidebar Rail'),
    ]

    STATUS_CHOICES = [
        ('PENDING_OTP', 'Pending OTP Verification'),
        ('PENDING_AI', 'Pending AI Moderation'),
        ('PENDING_ADMIN', 'Pending Admin Approval'),
        ('APPROVED_PENDING_PAYMENT', 'Approved - Pending Payment'),
        ('ACTIVE', 'Active'),
        ('DEACTIVATED', 'Deactivated'),
        ('REJECTED', 'Rejected'),
    ]

    PAYMENT_STATUS_CHOICES = [
        ('UNPAID', 'Unpaid'),
        ('PAID', 'Paid'),
        ('REFUNDED', 'Refunded'),
    ]

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    advertiser = models.ForeignKey(User, on_delete=models.CASCADE, null=True, blank=True, related_name='advertisements')
    title = models.CharField(max_length=255)
    sponsor_name = models.CharField(max_length=255, default='Sponsor')
    description = models.TextField(blank=True, default='')
    image_url = models.URLField(max_length=1000, blank=True, null=True)
    target_url = models.URLField(max_length=1000, default='https://iris.news')
    link_url = models.URLField(max_length=1000, blank=True, null=True) # Compatibility alias
    placement_zone = models.CharField(max_length=50, choices=PLACEMENT_ZONES, default='SIDEBAR_WIDGET')
    placement = models.CharField(max_length=50, default='sidebar_rail') # Compatibility alias
    
    # Self-Serve Advertiser Workflow Fields
    status = models.CharField(max_length=50, choices=STATUS_CHOICES, default='PENDING_OTP')
    ai_safety_passed = models.BooleanField(default=False)
    ai_rejection_reason = models.TextField(blank=True, null=True)
    admin_pricing_amount = models.DecimalField(max_digits=10, decimal_places=2, null=True, blank=True)
    payment_status = models.CharField(max_length=50, choices=PAYMENT_STATUS_CHOICES, default='UNPAID')
    
    clicks_count = models.PositiveIntegerField(default=0)
    impressions_count = models.PositiveIntegerField(default=0)
    is_active = models.BooleanField(default=True)
    active = models.BooleanField(default=True) # Compatibility alias
    created_at = models.DateTimeField(auto_now_add=True)

    def save(self, *args, **kwargs):
        if not self.link_url and self.target_url:
            self.link_url = self.target_url
        if not self.target_url and self.link_url:
            self.target_url = self.link_url
        self.active = self.is_active
        super().save(*args, **kwargs)

    def __str__(self):
        return f"[Ad] {self.title} ({self.status} | {self.placement_zone})"


class AdvertiserProfile(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name='advertiser_profile')
    phone_number = models.CharField(max_length=20, blank=True)
    is_phone_verified = models.BooleanField(default=False)
    otp_code = models.CharField(max_length=6, blank=True, null=True)
    identity_code = models.CharField(max_length=8, blank=True, null=True)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"[AdvertiserProfile] {self.user.username} (Verified: {self.is_phone_verified})"


# ==============================================================================
# 6. SYSTEM AUXILIARY MODELS
# ==============================================================================

class EmailVerificationCode(models.Model):
    email = models.EmailField(unique=True)
    code = models.CharField(max_length=6)
    created_at = models.DateTimeField(auto_now_add=True)

class PasswordResetCode(models.Model):
    email = models.EmailField(unique=True)
    code = models.CharField(max_length=6)
    created_at = models.DateTimeField(auto_now_add=True)

class ScrapeJob(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    status = models.CharField(max_length=50, default='PENDING')
    logs = models.TextField(default='')
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def append_log(self, text):
        import datetime
        timestamp = datetime.datetime.now().strftime("%H:%M:%S")
        self.logs += f"[{timestamp}] {text}\n"
        self.save()

class LoginAttempt(models.Model):
    username = models.CharField(max_length=150)
    ip_address = models.CharField(max_length=50)
    attempts = models.IntegerField(default=0)
    locked_until = models.DateTimeField(blank=True, null=True)

class SavedArticle(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='saved_articles')
    article = models.ForeignKey(ScrapedArticle, on_delete=models.CASCADE, related_name='saved_by_users')
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = ('user', 'article')
        ordering = ['-created_at']

class UserTopicFollow(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='followed_topics')
    category = models.CharField(max_length=100)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = ('user', 'category')

class ReadingHistory(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='reading_history')
    article = models.ForeignKey(ScrapedArticle, on_delete=models.CASCADE)
    read_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-read_at']
