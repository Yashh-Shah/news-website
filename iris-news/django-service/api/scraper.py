import os
import requests
import logging
import threading
from bs4 import BeautifulSoup
from .models import ScrapedArticle, ScrapeJob
from google import genai

logger = logging.getLogger(__name__)

# Fallback TF-IDF local embedding simulator if no Gemini API Key is configured
def get_simulated_embeddings(text):
    vocabulary = [
        "ai", "artificial", "intelligence", "model", "llm", "software", "google", "apple", "microsoft", "nvidia",
        "market", "stock", "inflation", "revenue", "finance", "economy", "investment", "trade", "banking", "crypto",
        "health", "medical", "clinical", "vaccine", "cancer", "drug", "therapy", "biotech", "wellness", "doctor",
        "cloud", "code", "cybersecurity", "server", "data", "database", "api", "framework", "web", "network",
        "fed", "rate", "bond", "share", "nasdaq", "dow", "index", "price", "profit", "loss", "capital",
        "patient", "fda", "hospital", "disease", "vaccination", "treatment", "trial", "study", "research", "science"
    ]
    
    text_lower = text.lower()
    vector = []
    for word in vocabulary:
        count = text_lower.count(word)
        vector.append(float(count))
        
    magnitude = sum([x**2 for x in vector])**0.5
    if magnitude > 0:
        vector = [x / magnitude for x in vector]
    else:
        vector = [0.0] * len(vocabulary)
        
    return vector

def get_vector_embeddings(text):
    api_key = os.environ.get("GEMINI_API_KEY")
    if not api_key:
        return get_simulated_embeddings(text)
        
    try:
        client = genai.Client(api_key=api_key)
        response = client.models.embed_content(
            model='text-embedding-004',
            contents=text
        )
        return response.embeddings[0].values
    except Exception as e:
        logger.error(f"Failed to generate Gemini embeddings: {str(e)}. Falling back to simulation.", exc_info=True)
        return get_simulated_embeddings(text)

def extract_full_text(url):
    headers = {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8'
    }
    try:
        response = requests.get(url, headers=headers, timeout=10)
        if response.status_code != 200:
            return None, f"HTTP Error status code: {response.status_code}"
            
        soup = BeautifulSoup(response.text, 'html.parser')
        for script in soup(["script", "style", "nav", "header", "footer"]):
            script.decompose()
            
        main_content = soup.find('article') or soup.find('main') or soup.find('div', class_='content') or soup.body
        if not main_content:
            main_content = soup
            
        paragraphs = main_content.find_all('p')
        cleaned_paragraphs = []
        for p in paragraphs:
            text = p.get_text().strip()
            if len(text) > 40 and not text.startswith(('Follow us', 'Read more', 'Sign up', 'Share this')):
                cleaned_paragraphs.append(text)
                
        if not cleaned_paragraphs:
            return None, "No readable content paragraphs found."
            
        full_text = "\n\n".join(cleaned_paragraphs)
        return full_text, None
        
    except Exception as e:
        return None, str(e)

def run_scrape_job_thread(job_id, article_ids):
    try:
        job = ScrapeJob.objects.get(id=job_id)
    except ScrapeJob.DoesNotExist:
        return
        
    job.status = 'RUNNING'
    job.append_log(f"Starting background scraper worker thread for {len(article_ids)} articles.")
    
    success_count = 0
    failed_count = 0
    
    for art_id in article_ids:
        try:
            art = ScrapedArticle.objects.get(id=art_id)
            job.append_log(f"Scraping full text for: '{art.title}' (Url: {art.url})")
            
            text, err = extract_full_text(art.url)
            if err:
                job.append_log(f"WARNING: Scraping failed for '{art.title}': {err}. Using RSS summary.")
                text = art.summary or art.title
                failed_count += 1
            else:
                art.content = text
                success_count += 1
                
            job.append_log(f"Generating vector embeddings for: '{art.title}'")
            embeddings = get_vector_embeddings(text)
            art.vector_embedding = embeddings
            art.save()
            
            job.append_log(f"SUCCESS: Ingested and embedded '{art.title}'")
            
        except Exception as e:
            job.append_log(f"CRITICAL: Failed processing article {art_id}: {str(e)}")
            failed_count += 1
            
    job.status = 'SUCCESS'
    job.append_log(f"Job finished. Successfully scraped: {success_count}, Failed/Fallback: {failed_count}.")
    job.save()

def trigger_full_text_scrape(article_ids, job_id):
    thread = threading.Thread(target=run_scrape_job_thread, args=(job_id, article_ids))
    thread.daemon = True
    thread.start()
