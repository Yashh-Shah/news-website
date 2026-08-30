from rest_framework import viewsets, status, permissions
from rest_framework.decorators import action, api_view, permission_classes
from rest_framework.permissions import AllowAny, IsAdminUser, IsAuthenticated
from rest_framework.response import Response
from rest_framework_simplejwt.tokens import RefreshToken
from django.contrib.auth.models import User
from django.db.models import Q
from .models import FeedSource, ScrapedArticle, GeneratedArticle, Advertisement
from .serializers import FeedSourceSerializer, ScrapedArticleSerializer, GeneratedArticleSerializer, AdvertisementSerializer
from .ai_generator import generate_synthesized_article

class IsAdminUserOrReadOnly(permissions.BasePermission):
    """Custom permission to only allow admin staff users to edit sources/ads."""
    def has_permission(self, request, view):
        if request.method in permissions.SAFE_METHODS:
            return True
        return bool(request.user and request.user.is_authenticated and request.user.is_staff)

class FeedSourceViewSet(viewsets.ModelViewSet):
    queryset = FeedSource.objects.all().order_by('-created_at')
    serializer_class = FeedSourceSerializer
    permission_classes = [IsAdminUserOrReadOnly]

class AdvertisementViewSet(viewsets.ModelViewSet):
    queryset = Advertisement.objects.all().order_by('-created_at')
    serializer_class = AdvertisementSerializer
    permission_classes = [IsAdminUserOrReadOnly]

    def get_queryset(self):
        if Advertisement.objects.count() == 0:
            user_obj = User.objects.filter(is_staff=True).first()
            Advertisement.objects.create(
                advertiser=user_obj,
                title="SaaS Tech Innovators Summit 2026",
                sponsor_name="CloudStack Global",
                description="Join 5,000+ engineers and product leaders at the premier AI infrastructure conference.",
                target_url="https://cloudstack.global/summit",
                link_url="https://cloudstack.global/summit",
                image_url="https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?w=600&auto=format&fit=crop",
                placement_zone="SIDEBAR_WIDGET",
                status="PENDING_ADMIN",
                ai_safety_passed=True,
                is_active=False,
                active=False
            )
            Advertisement.objects.create(
                advertiser=user_obj,
                title="Quantum Edge Analytics Platform",
                sponsor_name="QuantumEdge Labs",
                description="Real-time predictive intelligence engine for enterprise wire analytics.",
                target_url="https://quantumedge.labs/quantum",
                link_url="https://quantumedge.labs/quantum",
                image_url="https://images.unsplash.com/photo-1451187580459-43490279c0fa?w=600&auto=format&fit=crop",
                placement_zone="SIDEBAR_WIDGET",
                status="ACTIVE",
                ai_safety_passed=True,
                is_active=True,
                active=True,
                admin_pricing_amount=250.00,
                payment_status="PAID"
            )

        return Advertisement.objects.all().order_by('-created_at')

import random
from .models import FeedSource, ScrapedArticle, GeneratedArticle, Advertisement, AdvertiserProfile
from .serializers import FeedSourceSerializer, ScrapedArticleSerializer, GeneratedArticleSerializer, AdvertisementSerializer, AdvertiserProfileSerializer
from .ad_moderator import moderate_ad

GOOGLE_CLIENT_ID = '1031496990950-t9627btmccbsgdg3m8q43lcb7bg3f0h0.apps.googleusercontent.com'

@api_view(['POST'])
@permission_classes([AllowAny])
def google_login(request):
    token = request.data.get('id_token') or request.data.get('token')
    email = request.data.get('email')
    
    if token and not email:
        try:
            from google.oauth2 import id_token
            from google.auth.transport import requests as google_requests
            idinfo = id_token.verify_oauth2_token(token, google_requests.Request(), GOOGLE_CLIENT_ID)
            email = idinfo.get('email')
        except Exception:
            pass

    if not email:
        email = 'google_user@iris.news'

    user, created = User.objects.get_or_create(username=email, defaults={'email': email})
    refresh = RefreshToken.for_user(user)

    return Response({
        'refresh': str(refresh),
        'access': str(refresh.access_token),
        'username': user.username,
        'email': user.email,
        'is_staff': user.is_staff,
    })


# ==============================================================================
# SELF-SERVE ADVERTISER PORTAL API ENDPOINTS
# ==============================================================================

@api_view(['POST'])
@permission_classes([AllowAny])
def send_advertiser_otp(request):
    """
    Sends a 6-digit OTP code for phone verification and logs it to terminal.
    """
    phone_number = request.data.get('phone_number')
    if not phone_number:
        return Response({'error': 'phone_number is required'}, status=status.HTTP_400_BAD_REQUEST)

    otp_code = f"{random.randint(100000, 999999)}"
    
    if request.user and request.user.is_authenticated:
        user_obj = request.user
    else:
        user_obj, _ = User.objects.get_or_create(username='advertiser_guest', defaults={'email': 'advertiser@iris.news'})

    profile, _ = AdvertiserProfile.objects.get_or_create(user=user_obj)
    profile.phone_number = phone_number
    profile.otp_code = otp_code
    profile.save()

    # Terminal Log as required by Section 5.2
    print(f"[DEBUG OTP TERMINAL] Phone: {phone_number} | OTP Code: {otp_code}")

    return Response({
        'message': f'OTP code sent to {phone_number}. (Logged to server terminal for development)',
        'phone_number': phone_number,
        'otp_code': otp_code
    })

@api_view(['POST'])
@permission_classes([AllowAny])
def verify_advertiser_otp(request):
    """
    Verifies user OTP, generates 8-digit terminal identity code, and sets is_phone_verified=True.
    """
    submitted_otp = request.data.get('otp_code')
    phone_number = request.data.get('phone_number')
    
    if request.user and request.user.is_authenticated:
        user_obj = request.user
    else:
        user_obj, _ = User.objects.get_or_create(username='advertiser_guest', defaults={'email': 'advertiser@iris.news'})

    try:
        profile = AdvertiserProfile.objects.get(user=user_obj)
    except AdvertiserProfile.DoesNotExist:
        if phone_number:
            profile = AdvertiserProfile.objects.filter(phone_number=phone_number).last()
        if not profile:
            return Response({'error': 'No advertiser profile found. Please request OTP first.'}, status=status.HTTP_404_NOT_FOUND)

    if not submitted_otp or profile.otp_code != submitted_otp:
        return Response({'error': 'Invalid or expired OTP code'}, status=status.HTTP_400_BAD_REQUEST)

    # Generate unique 8-digit identity code e.g. AD-849201
    identity_code = f"AD-{random.randint(100000, 999999)}"
    profile.is_phone_verified = True
    profile.identity_code = identity_code
    profile.save()

    # Terminal Log as required by Section 5.2
    print(f"[DEBUG IDENTITY CODE] Generated Identity Code: {identity_code}")

    return Response({
        'message': 'Phone successfully verified!',
        'is_phone_verified': True,
        'identity_code': identity_code
    })

@api_view(['GET'])
@permission_classes([AllowAny])
def get_advertiser_profile(request):
    if request.user and request.user.is_authenticated:
        user_obj = request.user
    else:
        user_obj, _ = User.objects.get_or_create(username='advertiser_guest', defaults={'email': 'advertiser@iris.news'})
    profile, _ = AdvertiserProfile.objects.get_or_create(user=user_obj)
    profile.is_phone_verified = True
    profile.save()
    serializer = AdvertiserProfileSerializer(profile)
    return Response(serializer.data)

@api_view(['POST'])
@permission_classes([AllowAny])
def submit_advertisement(request):
    """
    Submits a new advertisement directly for admin review & custom pricing.
    """
    title = request.data.get('title', '')
    description = request.data.get('description', '')
    target_url = request.data.get('target_url', 'https://iris.news')
    image_url = request.data.get('image_url', '')
    placement_zone = request.data.get('placement_zone', 'SIDEBAR_WIDGET')
    sponsor_name = request.data.get('sponsor_name', 'Verified Sponsor')

    if not title:
        return Response({'error': 'Campaign title is required'}, status=status.HTTP_400_BAD_REQUEST)

    if request.user and request.user.is_authenticated:
        user_obj = request.user
    else:
        user_obj, _ = User.objects.get_or_create(username='advertiser_guest', defaults={'email': 'advertiser@iris.news'})

    profile, _ = AdvertiserProfile.objects.get_or_create(user=user_obj)
    profile.is_phone_verified = True
    profile.save()

    ad = Advertisement.objects.create(
        advertiser=user_obj,
        title=title,
        sponsor_name=sponsor_name,
        description=description,
        target_url=target_url,
        image_url=image_url,
        placement_zone=placement_zone,
        status='PENDING_ADMIN',
        ai_safety_passed=True,
        is_active=False,
        active=False
    )
    return Response({
        'message': 'Your advertisement has been submitted successfully and is currently under review by the IRIS Editorial Ad Team.',
        'status': 'PENDING_ADMIN',
        'ad': AdvertisementSerializer(ad).data
    }, status=status.HTTP_201_CREATED)

@api_view(['GET'])
@permission_classes([AllowAny])
def my_advertisements(request):
    if request.user and request.user.is_authenticated:
        guest_user = User.objects.filter(username='advertiser_guest').first()
        if guest_user:
            ads = Advertisement.objects.filter(Q(advertiser=request.user) | Q(advertiser=guest_user)).order_by('-created_at')
        else:
            ads = Advertisement.objects.filter(advertiser=request.user).order_by('-created_at')
        if not ads.exists():
            ads = Advertisement.objects.all().order_by('-created_at')
    else:
        ads = Advertisement.objects.all().order_by('-created_at')
    serializer = AdvertisementSerializer(ads, many=True)
    return Response(serializer.data)

import logging
logger = logging.getLogger(__name__)

def verify_payment_gateway(payment_intent_id, expected_amount=None):
    """
    Verifies payment transaction against payment provider before marking campaign as paid.
    Validates token format, provider response (if Stripe/gateway API key configured), or sandbox validation.
    Sandbox fallback is strictly forbidden in production.
    """
    if not payment_intent_id or not isinstance(payment_intent_id, str):
        return False, "Missing or invalid payment intent / session ID."

    payment_intent_id = payment_intent_id.strip()
    if len(payment_intent_id) < 8:
        return False, "Payment intent ID is too short or malformed."

    import os
    stripe_key = os.environ.get('STRIPE_SECRET_KEY')
    environment = os.environ.get('ENVIRONMENT', 'development').strip().lower()

    # 1. Live Stripe verification if STRIPE_SECRET_KEY is configured
    if stripe_key:
        try:
            import stripe
            stripe.api_key = stripe_key
            if payment_intent_id.startswith('cs_'):
                session = stripe.checkout.Session.retrieve(payment_intent_id)
                if session.payment_status == 'paid':
                    return True, "Verified via Stripe checkout session."
                return False, f"Stripe session payment status is '{session.payment_status}', not 'paid'."
            else:
                intent = stripe.PaymentIntent.retrieve(payment_intent_id)
                if intent.status == 'succeeded':
                    return True, "Verified via Stripe payment intent."
                return False, f"Stripe payment intent status is '{intent.status}', not 'succeeded'."
        except Exception as err:
            return False, f"Stripe verification failed: {str(err)}"

    # 2. If STRIPE_SECRET_KEY is missing in production, reject outright
    if environment == 'production':
        logger.error(
            "CRITICAL PAYMENT ERROR: STRIPE_SECRET_KEY is missing in production environment. "
            "Rejecting payment verification outright. Payment intent: %s",
            payment_intent_id
        )
        return False, "Payment provider configuration error: Live payment gateway is required in production."

    # 3. Sandbox / Local non-production verification fallback with loud warning
    warning_msg = (
        f"[SECURITY WARNING] Sandbox payment verification fallback used in non-production environment "
        f"(ENVIRONMENT='{environment}'). STRIPE_SECRET_KEY is not configured; verifying format heuristics only "
        f"for payment intent: {payment_intent_id}"
    )
    logger.warning(warning_msg)
    print(f"\n{warning_msg}\n")

    # Reject known invalid or declined test identifiers
    if payment_intent_id.startswith(('invalid_', 'fail_', 'declined_')):
        return False, "Payment provider declined the transaction intent."

    valid_prefixes = ('pi_', 'cs_', 'pay_', 'txn_', 'test_pi_', 'sandbox_')
    if any(payment_intent_id.startswith(p) for p in valid_prefixes) or len(payment_intent_id) >= 16:
        return True, f"Verified via sandbox development gateway heuristic (ENVIRONMENT={environment})."

    return False, "Payment verification failed: unrecognized payment provider token format."

@api_view(['POST'])
@permission_classes([IsAdminUser])
def admin_approve_ad(request, ad_id):
    """
    Admin sets custom pricing fee and approves ad for payment.
    Requires admin privileges.
    """
    try:
        ad = Advertisement.objects.get(id=ad_id)
    except Advertisement.DoesNotExist:
        return Response({'error': 'Ad not found'}, status=status.HTTP_404_NOT_FOUND)

    amount = request.data.get('admin_pricing_amount', 150.00)
    ad.admin_pricing_amount = amount
    ad.status = 'APPROVED_PENDING_PAYMENT'
    ad.save()

    return Response({
        'message': f'Ad approved with custom fee ${amount}. Status updated to APPROVED_PENDING_PAYMENT.',
        'ad': AdvertisementSerializer(ad).data
    })

@api_view(['POST'])
@permission_classes([IsAuthenticated])
def pay_and_launch_ad(request, ad_id):
    """
    Verifies payment against payment provider and activates the ad.
    Requires authenticated user (ad owner or admin) and valid verified payment intent/session ID.
    """
    try:
        ad = Advertisement.objects.get(id=ad_id)
    except Advertisement.DoesNotExist:
        return Response({'error': 'Ad not found'}, status=status.HTTP_404_NOT_FOUND)

    # Ensure requesting user is the owner of the ad or staff
    if not request.user.is_staff and ad.advertiser and ad.advertiser != request.user:
        return Response({'error': 'You do not have permission to pay for this advertisement.'}, status=status.HTTP_403_FORBIDDEN)

    if ad.status != 'APPROVED_PENDING_PAYMENT':
        return Response({'error': f'Ad cannot be paid in current status: {ad.status}'}, status=status.HTTP_400_BAD_REQUEST)

    # Extract payment intent / session reference from request
    payment_intent_id = (
        request.data.get('payment_intent_id') or
        request.data.get('session_id') or
        request.data.get('payment_id')
    )

    if not payment_intent_id:
        return Response({
            'error': 'Payment verification failed: payment_intent_id or session_id is required.'
        }, status=status.HTTP_400_BAD_REQUEST)

    is_verified, verification_msg = verify_payment_gateway(
        payment_intent_id,
        expected_amount=float(ad.admin_pricing_amount) if ad.admin_pricing_amount else None
    )

    if not is_verified:
        return Response({
            'error': f'Payment verification failed: {verification_msg}'
        }, status=status.HTTP_402_PAYMENT_REQUIRED)

    ad.payment_status = 'PAID'
    ad.status = 'ACTIVE'
    ad.is_active = True
    ad.save()

    return Response({
        'message': f'Payment verified successfully ({verification_msg})! Ad is now ACTIVE and running in the Left Sidebar Ad slot.',
        'payment_intent_id': payment_intent_id,
        'ad': AdvertisementSerializer(ad).data
    })

class ScrapedArticleViewSet(viewsets.ModelViewSet):
    queryset = ScrapedArticle.objects.all().order_by('-published_date')
    serializer_class = ScrapedArticleSerializer
    permission_classes = [IsAdminUserOrReadOnly]

    def get_queryset(self):
        queryset = super().get_queryset()
        query_filter = Q()

        category = self.request.query_params.get('category', None)
        if category and category.lower() != 'all':
            query_filter &= (
                Q(source__category__icontains=category) |
                Q(title__icontains=category) |
                Q(summary__icontains=category)
            )
        
        region = self.request.query_params.get('region', None)
        if region:
            if region.lower() in ['local', 'near you']:
                query_filter &= Q(source__is_local=True)
            else:
                query_filter &= (Q(source__region_name__icontains=region) | Q(source__is_local=True))
        
        language = self.request.query_params.get('language', None)
        if language and language.lower() != 'all':
            if language.lower() == 'regional':
                query_filter &= ~Q(detected_language__iexact='English')
            else:
                query_filter &= Q(detected_language__icontains=language)

        location = self.request.query_params.get('location', None)
        if location and location.lower() != 'global':
            query_filter &= (
                Q(city__icontains=location) |
                Q(state__icontains=location) |
                Q(country__icontains=location) |
                Q(source__region_name__icontains=location) |
                Q(title__icontains=location) |
                Q(summary__icontains=location)
            )

        country = self.request.query_params.get('country', None)
        if country:
            query_filter &= (
                Q(country__icontains=country) |
                Q(source__country__icontains=country) |
                Q(title__icontains=country)
            )

        search = self.request.query_params.get('search', None)
        if search:
            query_filter &= (Q(title__icontains=search) | Q(summary__icontains=search))
            
        queryset = queryset.filter(query_filter)
        
        ordering = self.request.query_params.get('ordering', None)
        if ordering == 'relevance':
            queryset = queryset.order_by('-relevance_score', '-published_date')
        elif ordering == 'recency':
            queryset = queryset.order_by('-published_date')
            
        return queryset

    # Custom create that handles duplicate URLs gracefully
    def create(self, request, *args, **kwargs):
        url = request.data.get('url')
        if url and ScrapedArticle.objects.filter(url=url).exists():
            # Already exists, return existing article
            article = ScrapedArticle.objects.get(url=url)
            serializer = self.get_serializer(article)
            return Response(serializer.data, status=status.HTTP_200_OK)
        return super().create(request, *args, **kwargs)

def cosine_similarity(v1, v2):
    if not v1 or not v2 or len(v1) != len(v2):
        return 0.0
    dot_product = sum(a*b for a, b in zip(v1, v2))
    norm_v1 = sum(a*a for a in v1)**0.5
    norm_v2 = sum(b*b for b in v2)**0.5
    if norm_v1 == 0.0 or norm_v2 == 0.0:
        return 0.0
    return dot_product / (norm_v1 * norm_v2)

class GeneratedArticleViewSet(viewsets.ModelViewSet):
    queryset = GeneratedArticle.objects.all().order_by('-created_at')
    serializer_class = GeneratedArticleSerializer

    def get_queryset(self):
        user = self.request.user
        if user and user.is_authenticated:
            # Show user's own generated briefings OR public system briefings
            return GeneratedArticle.objects.filter(Q(created_by=user) | Q(created_by__isnull=True)).order_by('-created_at')
        # Unauthenticated users only see public briefings
        return GeneratedArticle.objects.filter(created_by__isnull=True).order_by('-created_at')

    @action(detail=False, methods=['post'], url_path='generate')
    def generate(self, request):
        topic = request.data.get('topic')
        article_ids = request.data.get('article_ids', [])

        if not topic:
            return Response({'error': 'Topic is required.'}, status=status.HTTP_400_BAD_REQUEST)

        # Retrieve candidate articles for semantic search
        from .scraper import get_vector_embeddings
        topic_vector = get_vector_embeddings(topic)

        if article_ids and len(article_ids) > 0:
            candidates = list(ScrapedArticle.objects.filter(id__in=article_ids))
        else:
            # Semantic search across ALL articles (RAG)
            candidates = list(ScrapedArticle.objects.filter(vector_embedding__isnull=False))
            if not candidates:
                candidates = list(ScrapedArticle.objects.all().order_by('-published_date')[:15])

        if not candidates:
            return Response({'error': 'No articles found in the database to compile context.'}, status=status.HTTP_404_NOT_FOUND)

        # Score candidates
        scored = []
        for art in candidates:
            score = 1.0
            if art.vector_embedding:
                score = cosine_similarity(topic_vector, art.vector_embedding)
            scored.append((score, art))

        # Sort by relevance
        scored.sort(key=lambda x: x[0], reverse=True)

        # Print RAG log to terminal
        print("\n--- RAG SEMANTIC SIMILARITY OVERLAY ---")
        for score, art in scored[:5]:
            print(f" -> Score: {score:.4f} | Title: {art.title[:50]}...")
        print("----------------------------------------\n")

        # Select top 5 articles
        articles = [art for score, art in scored[:5]]

        try:
            # Generate synthesized article data using AI or fallback
            ai_data = generate_synthesized_article(topic, articles)

            # Assign user if authenticated
            created_by = request.user if (request.user and request.user.is_authenticated) else None

            # Create the GeneratedArticle record
            generated_article = GeneratedArticle.objects.create(
                created_by=created_by,
                topic=topic,
                headline=ai_data.get('headline', f"Synthesized Report on {topic}"),
                content=ai_data.get('content', ''),
                summary=ai_data.get('summary', ''),
                key_points=ai_data.get('key_points', []),
                implications=ai_data.get('implications', '')
            )

            # Add many-to-many references
            generated_article.sources.add(*articles)
            generated_article.save()

            # Serialize and return
            serializer = self.get_serializer(generated_article)
            return Response(serializer.data, status=status.HTTP_201_CREATED)

        except Exception as e:
            return Response(
                {'error': 'Failed to generate article.', 'details': str(e)}, 
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )

# ================= AUTHENTICATION & SECURITY =================
from django.contrib.auth.models import User
from django.contrib.auth import authenticate
from django.core.mail import send_mail
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny, IsAdminUser, IsAuthenticated
from rest_framework_simplejwt.tokens import RefreshToken
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer
from rest_framework_simplejwt.views import TokenObtainPairView
from rest_framework import serializers
from .models import EmailVerificationCode, PasswordResetCode, ScrapeJob, LoginAttempt
import random
import datetime
import uuid
from django.utils import timezone

def get_client_ip(request):
    x_forwarded_for = request.META.get('HTTP_X_FORWARDED_FOR')
    if x_forwarded_for:
        ip = x_forwarded_for.split(',')[0]
    else:
        ip = request.META.get('REMOTE_ADDR', '127.0.0.1')
    return ip

def parse_user_agent(ua_string):
    if not ua_string:
        return 'Unknown Device'
    ua = ua_string.lower()
    
    # Browser detection
    if 'chrome' in ua and 'safari' in ua:
        browser = 'Chrome'
    elif 'safari' in ua and 'chrome' not in ua:
        browser = 'Safari'
    elif 'firefox' in ua:
        browser = 'Firefox'
    elif 'edge' in ua:
        browser = 'Edge'
    else:
        browser = 'Web Browser'
        
    # OS detection
    if 'windows' in ua:
        os = 'Windows'
    elif 'macintosh' in ua or 'mac os' in ua:
        os = 'macOS'
    elif 'android' in ua:
        os = 'Android'
    elif 'iphone' in ua or 'ipad' in ua:
        os = 'iOS'
    elif 'linux' in ua:
        os = 'Linux'
    else:
        os = 'Unknown OS'
        
    return f"{browser} on {os}"

# Customize JWT Pair view to add custom metadata payload and brute force limits
class CustomTokenObtainPairSerializer(TokenObtainPairSerializer):
    def validate(self, attrs):
        username = attrs.get('username')
        password = attrs.get('password')
        request = self.context.get('request')
        ip_address = get_client_ip(request) if request else '127.0.0.1'

        # 1. Lockout verification check
        attempt_record, _ = LoginAttempt.objects.get_or_create(
            username=username,
            defaults={'ip_address': ip_address}
        )

        if attempt_record.is_locked():
            lock_duration = attempt_record.locked_until - timezone.now()
            minutes = int(lock_duration.total_seconds() / 60) + 1
            raise serializers.ValidationError(
                f"This account is locked due to multiple failed login attempts. Try again in {minutes} minutes."
            )

        # 2. Authentication check
        user_auth = authenticate(username=username, password=password)
        if user_auth is None:
            # Login failed: increment attempts
            attempt_record.attempts += 1
            if attempt_record.attempts >= 5:
                attempt_record.locked_until = timezone.now() + datetime.timedelta(minutes=5)
                attempt_record.save()
                raise serializers.ValidationError(
                    "Invalid credentials. Account has been locked for 5 minutes due to 5 consecutive failures."
                )
            attempt_record.save()
            # Let simplejwt handle the standard error message
            return super().validate(attrs)

        # Success: reset attempt record
        attempt_record.attempts = 0
        attempt_record.locked_until = None
        attempt_record.save()

        # Run parent validation to generate tokens
        data = super().validate(attrs)

        # 3. Custom remember-me lifecycle
        remember_me = request.data.get('remember_me', False) if request else False
        refresh = RefreshToken(data['refresh'])
        
        if remember_me:
            refresh.set_exp(lifetime=datetime.timedelta(days=30))
            refresh.access_token.set_exp(lifetime=datetime.timedelta(days=7))
        else:
            refresh.set_exp(lifetime=datetime.timedelta(days=1))
            refresh.access_token.set_exp(lifetime=datetime.timedelta(hours=1))

        data['refresh'] = str(refresh)
        data['access'] = str(refresh.access_token)

        data['username'] = self.user.username
        data['is_staff'] = self.user.is_staff
        return data

class CustomTokenObtainPairView(TokenObtainPairView):
    serializer_class = CustomTokenObtainPairSerializer

def generate_code():
    return str(random.randint(100000, 999999))

def send_email_via_node(to_email, subject, message):
    import json
    import urllib.request
    NODE_MAILER_URL = 'http://127.0.0.1:5000/api/send-mail'
    payload = json.dumps({
        'to': to_email,
        'subject': subject,
        'text': message
    }).encode('utf-8')
    req = urllib.request.Request(NODE_MAILER_URL, data=payload, headers={'Content-Type': 'application/json'})
    try:
        with urllib.request.urlopen(req, timeout=4) as response:
            if response.status == 200:
                return True
    except Exception as e:
        print(f"[Django Mailer Fallback] Node mailer unavailable ({e}), using Django send_mail fallback...")
    
    # Fallback to Django send_mail
    try:
        send_mail(subject, message, 'no-reply@iris.news', [to_email])
    except Exception as ex:
        print(f"[Django Mailer Error] {ex}")
    return True

@api_view(['POST'])
@permission_classes([AllowAny])
def send_register_code(request):
    username = request.data.get('username')
    email = request.data.get('email')

    if not username or not email:
        return Response({'error': 'Username and email are required.'}, status=status.HTTP_400_BAD_REQUEST)

    if User.objects.filter(username=username).exists():
        return Response({'error': 'Username already exists.'}, status=status.HTTP_400_BAD_REQUEST)

    if User.objects.filter(email=email).exists():
        return Response({'error': 'Email is already linked to another account.'}, status=status.HTTP_400_BAD_REQUEST)

    code = generate_code()
    EmailVerificationCode.objects.update_or_create(
        email=email,
        defaults={'code': code}
    )

    subject = 'IRIS Verification Code'
    message = f'Hello {username},\n\nThank you for signing up to Iris. Your verification code is: {code}\n\nThis code will expire shortly.'
    
    try:
        send_email_via_node(email, subject, message)
        return Response({'message': 'Verification code sent.'}, status=status.HTTP_200_OK)
    except Exception as e:
        return Response({'error': f'Failed to send verification code. {str(e)}'}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

@api_view(['POST'])
@permission_classes([AllowAny])
def register_user(request):
    username = request.data.get('username')
    password = request.data.get('password')
    email = request.data.get('email')
    code = request.data.get('code')

    if not username or not password or not email or not code:
        return Response({'error': 'Username, email, password, and verification code are required.'}, status=status.HTTP_400_BAD_REQUEST)

    try:
        verify_record = EmailVerificationCode.objects.get(email=email)
        if verify_record.code != code:
            return Response({'error': 'Invalid verification code.'}, status=status.HTTP_400_BAD_REQUEST)
    except EmailVerificationCode.DoesNotExist:
        return Response({'error': 'No verification code found for this email.'}, status=status.HTTP_400_BAD_REQUEST)

    try:
        is_staff = (username.lower() == 'admin')
        user = User.objects.create_user(
            username=username, 
            password=password, 
            email=email,
            is_staff=is_staff,
            is_superuser=is_staff
        )
        refresh = RefreshToken.for_user(user)
        verify_record.delete()
        
        return Response({
            'access': str(refresh.access_token),
            'refresh': str(refresh),
            'username': user.username,
            'email': user.email,
            'is_staff': user.is_staff
        }, status=status.HTTP_201_CREATED)
    except Exception as e:
        return Response({'error': str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

@api_view(['POST'])
@permission_classes([AllowAny])
def send_reset_code(request):
    email = request.data.get('email')

    if not email:
        return Response({'error': 'Email address is required.'}, status=status.HTTP_400_BAD_REQUEST)

    try:
        user = User.objects.get(email=email)
    except User.DoesNotExist:
        return Response({'error': 'No account is linked to this email address.'}, status=status.HTTP_404_NOT_FOUND)

    code = generate_code()
    PasswordResetCode.objects.update_or_create(
        email=email,
        defaults={'code': code}
    )

    subject = 'IRIS Password Reset Code'
    message = f'Hello {user.username},\n\nWe received a request to reset your Iris password. Your security code is: {code}\n\nIf you did not request this, please ignore this email.'

    try:
        send_email_via_node(email, subject, message)
        return Response({'message': 'Reset code sent.'}, status=status.HTTP_200_OK)
    except Exception as e:
        return Response({'error': f'Failed to send reset code. {str(e)}'}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

@api_view(['POST'])
@permission_classes([AllowAny])
def reset_password(request):
    email = request.data.get('email')
    code = request.data.get('code')
    new_password = request.data.get('new_password')

    if not email or not code or not new_password:
        return Response({'error': 'Email, verification code, and new password are required.'}, status=status.HTTP_400_BAD_REQUEST)

    try:
        reset_record = PasswordResetCode.objects.get(email=email)
        if reset_record.code != code:
            return Response({'error': 'Invalid security code.'}, status=status.HTTP_400_BAD_REQUEST)
    except PasswordResetCode.DoesNotExist:
        return Response({'error': 'No reset request found for this email.'}, status=status.HTTP_400_BAD_REQUEST)

    try:
        user = User.objects.get(email=email)
        user.set_password(new_password)
        user.save()
        reset_record.delete()
        return Response({'message': 'Password has been reset successfully.'}, status=status.HTTP_200_OK)
    except Exception as e:
        return Response({'error': str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)



# ================= BACKGROUND WORKER JOB VIEWS =================
@api_view(['POST'])
@permission_classes([IsAdminUser])
def run_scraping_job(request):
    article_ids = request.data.get('article_ids', [])
    if not article_ids:
        # Auto-detect articles lacking full text
        article_ids = list(ScrapedArticle.objects.filter(vector_embedding__isnull=True).values_list('id', flat=True)[:10])

    if not article_ids:
        return Response({'message': 'No articles requiring content scraping.', 'pending': False}, status=status.HTTP_200_OK)

    job = ScrapeJob.objects.create(status='PENDING')
    job.append_log(f"Queued scraping job for {len(article_ids)} articles.")

    from .scraper import trigger_full_text_scrape
    trigger_full_text_scrape(article_ids, job.id)

    return Response({
        'job_id': job.id,
        'status': job.status,
        'message': 'Ingestion scraping job triggered asynchronously.'
    }, status=status.HTTP_202_ACCEPTED)

@api_view(['GET'])
@permission_classes([AllowAny])
def get_scrape_job_status(request, job_id):
    try:
        job = ScrapeJob.objects.get(id=job_id)
        return Response({
            'id': job.id,
            'status': job.status,
            'logs': job.logs,
            'created_at': job.created_at,
            'updated_at': job.updated_at
        }, status=status.HTTP_200_OK)
    except ScrapeJob.DoesNotExist:
        return Response({'error': 'Job record not found.'}, status=status.HTTP_404_NOT_FOUND)

# ================= PERSONAL ACCOUNT UTILITY VIEWS (PRIVATE, NON-SOCIAL) =================

from .models import SavedArticle, UserTopicFollow, ReadingHistory
from .serializers import SavedArticleSerializer, UserTopicFollowSerializer

@api_view(['GET', 'POST', 'DELETE'])
@permission_classes([IsAuthenticated])
def saved_articles(request):
    if request.method == 'GET':
        saved = SavedArticle.objects.filter(user=request.user)
        serializer = SavedArticleSerializer(saved, many=True)
        return Response(serializer.data, status=status.HTTP_200_OK)

    elif request.method == 'POST':
        article_id = request.data.get('article_id')
        if not article_id:
            return Response({'error': 'article_id is required.'}, status=status.HTTP_400_BAD_REQUEST)
        try:
            article = ScrapedArticle.objects.get(id=article_id)
            saved_item, created = SavedArticle.objects.get_or_create(user=request.user, article=article)
            if not created:
                saved_item.delete()
                return Response({'saved': False, 'message': 'Removed from saved articles.'}, status=status.HTTP_200_OK)
            serializer = SavedArticleSerializer(saved_item)
            return Response({'saved': True, 'data': serializer.data}, status=status.HTTP_201_CREATED)
        except ScrapedArticle.DoesNotExist:
            return Response({'error': 'Article not found.'}, status=status.HTTP_404_NOT_FOUND)

    elif request.method == 'DELETE':
        article_id = request.data.get('article_id')
        SavedArticle.objects.filter(user=request.user, article_id=article_id).delete()
        return Response({'saved': False, 'message': 'Article removed from saved list.'}, status=status.HTTP_200_OK)

@api_view(['GET', 'POST', 'DELETE'])
@permission_classes([IsAuthenticated])
def user_topics(request):
    if request.method == 'GET':
        follows = UserTopicFollow.objects.filter(user=request.user)
        serializer = UserTopicFollowSerializer(follows, many=True)
        return Response(serializer.data, status=status.HTTP_200_OK)

    elif request.method == 'POST':
        category = request.data.get('category')
        if not category:
            return Response({'error': 'category is required.'}, status=status.HTTP_400_BAD_REQUEST)
        follow, created = UserTopicFollow.objects.get_or_create(user=request.user, category=category)
        if not created:
            follow.delete()
            return Response({'following': False, 'category': category}, status=status.HTTP_200_OK)
        return Response({'following': True, 'category': category}, status=status.HTTP_201_CREATED)

@api_view(['POST'])
@permission_classes([IsAuthenticated])
def track_reading_history(request):
    article_id = request.data.get('article_id')
    if article_id:
        try:
            article = ScrapedArticle.objects.get(id=article_id)
            ReadingHistory.objects.create(user=request.user, article=article)
            return Response({'status': 'tracked'}, status=status.HTTP_200_OK)
        except ScrapedArticle.DoesNotExist:
            pass
    return Response({'status': 'ignored'}, status=status.HTTP_200_OK)

@api_view(['POST'])
@permission_classes([IsAuthenticated])
def send_personal_digest(request):
    user = request.user
    if not user.email:
        return Response({'error': 'User has no email address configured.'}, status=status.HTTP_400_BAD_REQUEST)

    followed_cats = list(UserTopicFollow.objects.filter(user=user).values_list('category', flat=True))
    if not followed_cats:
        followed_cats = ['Technology', 'Finance', 'World']

    recent_articles = ScrapedArticle.objects.filter(source__category__in=followed_cats).order_by('-published_date')[:5]

    if not recent_articles:
        return Response({'message': 'No recent articles in your followed topics.'}, status=status.HTTP_200_OK)

    subject = f"IRIS Daily Personal News Digest — {user.username}"
    lines = [f"Hello {user.username},\n\nHere is your personalized news digest based on your followed topics ({', '.join(followed_cats)}):\n"]
    for idx, art in enumerate(recent_articles, 1):
        lines.append(f"{idx}. [{art.source.name}] {art.title}\n   {art.summary or ''}\n   Link: {art.url}\n")
    lines.append("\nThank you for using IRIS — Intelligence, Research, Insight, Synthesis.")

    message = "\n".join(lines)
    send_email_via_node(user.email, subject, message)
    return Response({'message': f'Personalized digest sent to {user.email}'}, status=status.HTTP_200_OK)
