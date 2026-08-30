from django.contrib import admin
from django.contrib import messages
from django.utils.html import format_html
import requests

from .models import (
    Category, FeedSource, ScrapedArticle, GeneratedArticle,
    Advertisement, ScrapeJob, LoginAttempt
)

# ==============================================================================
# 1. CATEGORY ADMIN (Hierarchical Parent-Child & Prepopulated Slugs)
# ==============================================================================

@admin.register(Category)
class CategoryAdmin(admin.ModelAdmin):
    list_display = ('name', 'slug', 'parent', 'icon', 'created_at')
    list_filter = ('parent',)
    search_fields = ('name', 'slug')
    prepopulated_fields = {'slug': ('name',)}

# ==============================================================================
# 2. FEED SOURCE ADMIN (Manual Trigger Ingestion Action)
# ==============================================================================

@admin.register(FeedSource)
class FeedSourceAdmin(admin.ModelAdmin):
    list_display = ('name', 'category', 'language', 'credibility_tier', 'active', 'url', 'created_at')
    list_filter = ('language', 'credibility_tier', 'active', 'category')
    search_fields = ('name', 'url', 'category')
    actions = ['trigger_immediate_ingestion', 'activate_sources', 'deactivate_sources']

    @admin.action(description="⚡ Trigger Immediate Ingestion for Selected Sources")
    def trigger_immediate_ingestion(self, request, queryset):
        active_count = queryset.filter(active=True).count()
        if active_count == 0:
            self.message_user(request, "No active sources selected for ingestion.", level=messages.WARNING)
            return

        # Trigger Node ingestion endpoint
        try:
          node_url = 'http://127.0.0.1:5000/api/aggregate'
          response = requests.post(node_url, timeout=10)
          if response.status_code == 200:
              data = response.json()
              self.message_user(
                  request,
                  f"Successfully triggered ingestion workflow. Total added: {data.get('totalAdded', 0)} articles.",
                  level=messages.SUCCESS
              )
          else:
              self.message_user(request, f"Node service returned status {response.status_code}", level=messages.ERROR)
        except Exception as e:
            self.message_user(request, f"Failed to trigger Node service: {str(e)}", level=messages.ERROR)

    @admin.action(description="Activate selected sources")
    def activate_sources(self, request, queryset):
        updated = queryset.update(active=True)
        self.message_user(request, f"Activated {updated} sources.", level=messages.SUCCESS)

    @admin.action(description="Deactivate selected sources")
    def deactivate_sources(self, request, queryset):
        updated = queryset.update(active=False)
        self.message_user(request, f"Deactivated {updated} sources.", level=messages.SUCCESS)

# ==============================================================================
# 3. SCRAPED ARTICLE ADMIN (Bento Grid, Breaking Ticker & Soft Delete Controls)
# ==============================================================================

@admin.register(ScrapedArticle)
class ScrapedArticleAdmin(admin.ModelAdmin):
    list_display = (
        'title_preview', 'source_name', 'published_date', 'detected_language',
        'is_featured_badge', 'is_pinned_badge', 'is_hidden'
    )
    list_filter = ('is_featured', 'is_pinned', 'is_hidden', 'detected_language', 'headline_sentiment')
    search_fields = ('title', 'summary', 'source__name')
    actions = [
        'feature_on_bento_grid', 'unfeature_from_bento_grid',
        'pin_to_breaking_ticker', 'unpin_from_breaking_ticker',
        'soft_delete_hide', 'restore_article'
    ]

    def title_preview(self, obj):
        return obj.title[:65] + ('...' if len(obj.title) > 65 else '')
    title_preview.short_description = "Article Title"

    def source_name(self, obj):
        return obj.source.name if obj.source else "Unknown"
    source_name.short_description = "Source"

    def is_featured_badge(self, obj):
        if obj.is_featured:
            return format_html('<span style="color: #2ea050; font-weight: bold;">★ Bento Hero</span>')
        return "No"
    is_featured_badge.short_description = "Bento Grid"

    def is_pinned_badge(self, obj):
        if obj.is_pinned:
            return format_html('<span style="color: #c8a04a; font-weight: bold;">📌 Pinned</span>')
        return "No"
    is_pinned_badge.short_description = "Breaking Ticker"

    @admin.action(description="★ Feature selected articles on Gen-Z Bento Grid")
    def feature_on_bento_grid(self, request, queryset):
        updated = queryset.update(is_featured=True)
        self.message_user(request, f"Featured {updated} articles on Bento Grid Hero.", level=messages.SUCCESS)

    @admin.action(description="Remove from Bento Grid")
    def unfeature_from_bento_grid(self, request, queryset):
        updated = queryset.update(is_featured=False)
        self.message_user(request, f"Removed {updated} articles from Bento Grid.", level=messages.INFO)

    @admin.action(description="📌 Pin selected articles to Breaking Ticker")
    def pin_to_breaking_ticker(self, request, queryset):
        updated = queryset.update(is_pinned=True)
        self.message_user(request, f"Pinned {updated} articles to Breaking Ticker.", level=messages.SUCCESS)

    @admin.action(description="Unpin from Breaking Ticker")
    def unpin_from_breaking_ticker(self, request, queryset):
        updated = queryset.update(is_pinned=False)
        self.message_user(request, f"Unpinned {updated} articles from Ticker.", level=messages.INFO)

    @admin.action(description="🚫 Hide / Soft-Delete selected articles")
    def soft_delete_hide(self, request, queryset):
        updated = queryset.update(is_hidden=True)
        self.message_user(request, f"Hidden {updated} articles from live site.", level=messages.WARNING)

    @admin.action(description="Restore hidden articles")
    def restore_article(self, request, queryset):
        updated = queryset.update(is_hidden=False)
        self.message_user(request, f"Restored {updated} articles.", level=messages.SUCCESS)

# ==============================================================================
# 4. GENERATED ARTICLE ADMIN (AI Summary Review & Manual Override)
# ==============================================================================

@admin.register(GeneratedArticle)
class GeneratedArticleAdmin(admin.ModelAdmin):
    list_display = ('headline', 'topic', 'created_by', 'model_name', 'created_at')
    list_filter = ('model_name', 'created_at')
    search_fields = ('headline', 'topic', 'summary', 'content')
    fields = ('topic', 'headline', 'summary', 'content', 'key_points', 'implications', 'created_by', 'associated_cluster', 'model_name')

from .models import (
    Category, FeedSource, ScrapedArticle, GeneratedArticle,
    Advertisement, ScrapeJob, LoginAttempt, AdvertiserProfile
)

# ==============================================================================
# 5. ADVERTISEMENT & ADVERTISER PORTAL ADMIN
# ==============================================================================

@admin.register(Advertisement)
class AdvertisementAdmin(admin.ModelAdmin):
    list_display = ('title', 'advertiser', 'placement_zone', 'status', 'ai_safety_passed', 'admin_pricing_amount', 'payment_status', 'is_active', 'created_at')
    list_filter = ('status', 'payment_status', 'ai_safety_passed', 'placement_zone', 'is_active')
    search_fields = ('title', 'sponsor_name', 'target_url', 'description')
    actions = ['approve_and_request_payment', 'activate_ads', 'deactivate_ads', 'reset_metrics']

    @admin.action(description="💰 Approve Selected Ads & Request Payment ($150 Standard Fee)")
    def approve_and_request_payment(self, request, queryset):
        count = 0
        for ad in queryset.filter(status='PENDING_ADMIN'):
            ad.admin_pricing_amount = ad.admin_pricing_amount or 150.00
            ad.status = 'APPROVED_PENDING_PAYMENT'
            ad.save()
            count += 1
        self.message_user(request, f"Approved {count} ads for payment checkout.", level=messages.SUCCESS)

    @admin.action(description="Activate selected ad placements")
    def activate_ads(self, request, queryset):
        updated = queryset.update(is_active=True, active=True, status='ACTIVE', payment_status='PAID')
        self.message_user(request, f"Activated {updated} ad placements.", level=messages.SUCCESS)

    @admin.action(description="Deactivate selected ad placements")
    def deactivate_ads(self, request, queryset):
        updated = queryset.update(is_active=False, active=False)
        self.message_user(request, f"Deactivated {updated} ad placements.", level=messages.INFO)

    @admin.action(description="Reset click & impression metrics")
    def reset_metrics(self, request, queryset):
        updated = queryset.update(clicks_count=0, impressions_count=0)
        self.message_user(request, f"Reset analytics for {updated} ad placements.", level=messages.SUCCESS)


@admin.register(AdvertiserProfile)
class AdvertiserProfileAdmin(admin.ModelAdmin):
    list_display = ('user', 'phone_number', 'is_phone_verified', 'identity_code', 'created_at')
    list_filter = ('is_phone_verified', 'created_at')
    search_fields = ('user__username', 'phone_number', 'identity_code')
