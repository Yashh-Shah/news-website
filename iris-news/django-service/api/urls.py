from django.urls import path, include
from rest_framework.routers import DefaultRouter
from rest_framework_simplejwt.views import TokenRefreshView
from .views import (
    FeedSourceViewSet, ScrapedArticleViewSet, GeneratedArticleViewSet, AdvertisementViewSet,
    register_user, CustomTokenObtainPairView, google_login, send_register_code,
    send_reset_code, reset_password, run_scraping_job, get_scrape_job_status,
    saved_articles, user_topics, track_reading_history, send_personal_digest,
    send_advertiser_otp, verify_advertiser_otp, get_advertiser_profile,
    submit_advertisement, my_advertisements, admin_approve_ad, pay_and_launch_ad
)

router = DefaultRouter()
router.register(r'sources', FeedSourceViewSet, basename='source')
router.register(r'articles', ScrapedArticleViewSet, basename='article')
router.register(r'generated-articles', GeneratedArticleViewSet, basename='generated-article')
router.register(r'ads', AdvertisementViewSet, basename='ad')

urlpatterns = [
    # Self-Serve Advertiser Portal Endpoints (Must be above router.urls to avoid UUID matching)
    path('ads/send-otp/', send_advertiser_otp, name='send_advertiser_otp'),
    path('ads/verify-phone/', verify_advertiser_otp, name='verify_advertiser_otp'),
    path('ads/profile/', get_advertiser_profile, name='get_advertiser_profile'),
    path('ads/submit/', submit_advertisement, name='submit_advertisement'),
    path('ads/my-ads/', my_advertisements, name='my_advertisements'),
    path('ads/<uuid:ad_id>/admin-approve/', admin_approve_ad, name='admin_approve_ad'),
    path('ads/<uuid:ad_id>/pay/', pay_and_launch_ad, name='pay_and_launch_ad'),

    path('', include(router.urls)),
    path('register/', register_user, name='register'),
    path('login/', CustomTokenObtainPairView.as_view(), name='login'),
    path('google-login/', google_login, name='google_login'),
    path('token/refresh/', TokenRefreshView.as_view(), name='token_refresh'),
    path('send-register-code/', send_register_code, name='send_register_code'),
    path('send-reset-code/', send_reset_code, name='send_reset_code'),
    path('reset-password/', reset_password, name='reset_password'),
    path('scrape/', run_scraping_job, name='run_scraping_job'),
    path('scrape-jobs/<uuid:job_id>/', get_scrape_job_status, name='get_scrape_job_status'),
    path('saved/', saved_articles, name='saved_articles'),
    path('topics/follow/', user_topics, name='user_topics'),
    path('reading-history/', track_reading_history, name='track_reading_history'),
    path('digest/send/', send_personal_digest, name='send_personal_digest'),
]
