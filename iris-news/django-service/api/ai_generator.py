import os
import json
import logging
try:
    from google import genai
    from google.genai import types
except ImportError:
    genai = None
    types = None

logger = logging.getLogger(__name__)

# Fallback NLP synthesis logic if no Gemini API Key is configured
def generate_fallback_article(topic, articles):
    source_names = list(set([a.source.name for a in articles]))
    sources_str = ", ".join(source_names)
    
    headline = f"Synthesized Report: Key Developments in {topic.title()}"
    
    # Extract points from summaries
    extracted_points = []
    for i, a in enumerate(articles):
        ref_num = i + 1
        summary_lines = [line.strip() for line in (a.summary or "").split('.') if len(line.strip()) > 15]
        if summary_lines:
            extracted_points.append(f"{summary_lines[0]} (Source: {a.source.name} [^{ref_num}])")
        else:
            extracted_points.append(f"Recent updates regarding {a.title} [^{ref_num}]")

    # Limit key points to 4
    key_points = extracted_points[:4]
    if not key_points:
        key_points = [f"Monitored key changes in {topic} across sources.", f"Aggregated reporting from {sources_str}."]

    summary = (
        f"This report synthesizes coverage of '{topic}' from leading publishers like {sources_str}. "
        f"It details significant shifts, current progress, and the industry impact of these announcements."
    )

    implications = (
        f"The reports on {topic} indicate a growing convergence of opinion across industry players. "
        f"As these trends solidify, businesses operating in this domain should anticipate changes in consumer "
        f"expectations and regulatory alignment. The collective data points to rapid transformation in the near term."
    )

    # Build detailed body content
    content_parts = [
        f"# {headline}\n",
        f"**Date:** July 2026 | **Sources Synthesized:** {sources_str}\n",
        f"## Executive Overview\n",
        f"Recent reports from {sources_str} highlight crucial transitions in **{topic}**. By analyzing multiple feeds, we observe "
        f"several converging trends. This synthesis highlights key developments and examines the broader context of these events.\n",
        f"## Deep Dive Analysis\n"
    ]

    for i, a in enumerate(articles):
        ref_num = i + 1
        content_parts.append(
            f"### {a.title}\n"
            f"According to reporting from *{a.source.name}*, there has been substantial movement in this space. "
            f"{a.summary or 'Details are unfolding quickly as developers and analysts assess the situation.'} "
            f"This development represents a critical piece of the broader picture, reflecting shifts in market demand and technological capability [^{ref_num}].\n"
        )

    content_parts.append("## Industry Implications\n")
    content_parts.append(
        f"The convergence of these events suggests that {topic} is entering a mature phase. "
        f"Organizations and stakeholders will need to adapt swiftly. Key areas of focus include scaling infrastructure, "
        f"securing talent, and managing consumer expectations during this transition.\n"
    )

    content_parts.append("## References\n")
    for i, a in enumerate(articles):
        ref_num = i + 1
        content_parts.append(f"[^{ref_num}]: **{a.source.name}** - *{a.title}* [Original Article]({a.url})\n")

    content = "\n".join(content_parts)

    return {
        "headline": headline,
        "content": content,
        "summary": summary,
        "key_points": key_points,
        "implications": implications
    }

def generate_synthesized_article(topic, articles):
    api_key = os.environ.get("GEMINI_API_KEY")
    if not api_key:
        logger.info("GEMINI_API_KEY environment variable not found. Using local NLP synthesis engine.")
        return generate_fallback_article(topic, articles)

    try:
        client = genai.Client(api_key=api_key)
        
        articles_context = []
        for i, a in enumerate(articles):
            ref_num = i + 1
            articles_context.append(
                f"Source ID: {ref_num}\n"
                f"Publisher: {a.source.name}\n"
                f"Title: {a.title}\n"
                f"Date: {a.published_date}\n"
                f"Summary: {a.summary}\n"
                f"URL: {a.url}\n"
                f"---"
            )
        
        articles_data = "\n".join(articles_context)
        
        prompt = f"""
        You are an expert news editor and investigative journalist.
        Your task is to write a highly professional, comprehensive, and engaging original news article synthesizing coverage on the topic: "{topic}".
        
        You have been provided with the following source articles:
        {articles_data}
        
        Requirements:
        1. Create an original, catchy, and professional headline.
        2. Synthesize the provided information into a unified, coherent narrative. Do not just list summaries. Connect the threads, compare viewpoints if they differ, and explain the global significance.
        3. Inject proper inline footnote citations referring to the Source ID provided. Use the format [^X] where X is the Source ID (e.g. "...as reported by TechCrunch [^1]").
        4. Include a "References" section at the end of the article, formatted exactly as markdown footnotes mapping the Source ID to the original article title, source name, and URL. Format: "[^1]: **SourceName** - *ArticleTitle* [Original Article](url)".
        5. Generate a short TL;DR summary (1-2 sentences).
        6. Extract 3-4 bullet key points / takeaways.
        7. Analyze the broader market, societal, or technological implications of these developments.
        
        You MUST respond ONLY with a JSON object matching this exact structure:
        {{
            "headline": "A catchy, professional headline string",
            "content": "Detailed, formatted markdown string for the article, including headers, paragraphs, inline citations [^1], and the References section at the end.",
            "summary": "1-2 sentence TL;DR summary string.",
            "key_points": ["Key point 1 string", "Key point 2 string", "Key point 3 string"],
            "implications": "Broader implications and outlook section (2-3 sentences)."
        }}
        
        Return valid JSON only. Do not wrap in markdown ```json blocks.
        """
        
        response = client.models.generate_content(
            model='gemini-2.5-flash',
            contents=prompt,
            config=types.GenerateContentConfig(
                response_mime_type="application/json"
            )
        )
        
        result = json.loads(response.text.strip())
        return result
        
    except Exception as e:
        logger.error(f"Error calling Gemini API: {str(e)}. Falling back to local synthesis.", exc_info=True)
        return generate_fallback_article(topic, articles)
