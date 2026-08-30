"""
AI Safety Moderation Module for IRIS News Advertiser Portal
Scans ad title, description, target URL, and image URL against strict safety guardrails.
"""
import re

PROHIBITED_KEYWORDS = [
    # Gambling / Betting
    r'\bcasino\b', r'\bbetting\b', r'\bpoker\b', r'\broulette\b', r'\bslots?\b', r'\bjackpot\b', r'\bwager\b',
    # Adult Content / Nudity
    r'\badult\b', r'\bnude\b', r'\bnudity\b', r'\bsex\b', r'\bporn\b', r'\berotic\b', r'\bxxx\b',
    # Scams & Fraud
    r'\bget rich quick\b', r'\bguaranteed returns?\b', r'\bcrypto scam\b', r'\bfree money\b', r'\bwire transfer fraud\b',
    # Weapons & Violence
    r'\bweapons?\b', r'\bfirearms?\b', r'\bammo\b', r'\bexplosives?\b', r'\bkill\b',
    # Hate Speech & Harassment
    r'\bhate speech\b', r'\bracist\b', r'\bextremis[tm]\b', r'\bterrorism\b'
]

def moderate_ad(title="", description="", image_url="", target_url=""):
    """
    Automated AI moderation scanner evaluating content for compliance with IRIS NEWS Ad Policy.
    Returns dict: {'is_safe': bool, 'rejection_reason': str or None}
    """
    combined_text = f"{title} {description} {target_url} {image_url}".lower()

    for pattern in PROHIBITED_KEYWORDS:
        if re.search(pattern, combined_text, re.IGNORECASE):
            clean_term = pattern.replace(r'\b', '').replace(r'\s?', '').replace('?', '')
            return {
                'is_safe': False,
                'rejection_reason': f"Ad content contains prohibited category keyword: '{clean_term}' matching safety policy (Gambling/Adult/Scam/Weapons/Hate Speech)."
            }

    # URL protocol check
    if target_url and not (target_url.startswith("http://") or target_url.startswith("https://")):
        return {
            'is_safe': False,
            'rejection_reason': "Target URL must be a valid HTTP or HTTPS web address."
        }

    return {
        'is_safe': True,
        'rejection_reason': None
    }
