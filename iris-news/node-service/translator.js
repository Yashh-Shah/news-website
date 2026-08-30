const axios = require('axios');

const GEMINI_API_KEY = process.env.GEMINI_API_KEY || '';

function detectLanguage(text) {
  if (!text) return 'English';
  
  if (/[\u0900-\u097F]/.test(text)) return 'Hindi';
  if (/[\u0B80-\u0BFF]/.test(text)) return 'Tamil';
  if (/[\u0C00-\u0C7F]/.test(text)) return 'Telugu';
  if (/[\u0980-\u09FF]/.test(text)) return 'Bengali';
  if (/[\u0A80-\u0AFF]/.test(text)) return 'Gujarati';
  if (/[\u0D00-\u0D7F]/.test(text)) return 'Malayalam';
  if (/[\u0C80-\u0CFF]/.test(text)) return 'Kannada';
  if (/[\u0600-\u06FF]/.test(text)) return 'Urdu';

  return 'English';
}

function detectSentiment(title) {
  const t = (title || '').toLowerCase();
  if (/\b(breaking|urgent|alert|just in|emergency)\b/i.test(t)) return 'Breaking';
  if (/\b(crash|crisis|fire|dead|death|kill|warns|drop|fail|collapse|threat|attack)\b/i.test(t)) return 'Critical';
  if (/\b(soars|rallies|growth|success|win|breakthrough|record|surges|gain|profit)\b/i.test(t)) return 'Positive';
  return 'Neutral';
}

async function processMultilingualArticle(headline, summary, content, sourceLanguage = 'Auto-Detect') {
  const detectedLang = sourceLanguage === 'Auto-Detect' ? detectLanguage(`${headline} ${summary}`) : sourceLanguage;
  const sentiment = detectSentiment(headline);

  if (detectedLang === 'English' && !GEMINI_API_KEY) {
    return {
      detected_language: 'English',
      translated_title_en: headline,
      translated_summary_en: summary,
      sentiment
    };
  }

  if (GEMINI_API_KEY) {
    try {
      const promptText = `
You are an expert multilingual journalist and translator.
Source Language: ${detectedLang}
Headline: ${headline}
Summary/Body: ${summary || content || ''}

Respond ONLY with valid JSON in this structure:
{
  "detected_language": "${detectedLang}",
  "translated_title_en": "English title translation",
  "translated_summary_en": "Neutral 2-sentence summary in English",
  "sentiment": "Positive | Neutral | Critical | Breaking"
}
`;

      const geminiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${GEMINI_API_KEY}`;
      const response = await axios.post(geminiUrl, {
        contents: [{ parts: [{ text: promptText }] }],
        generationConfig: { responseMimeType: "application/json" }
      });

      const text = response.data?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (text) {
        const parsed = JSON.parse(text);
        return {
          detected_language: parsed.detected_language || detectedLang,
          translated_title_en: parsed.translated_title_en || headline,
          translated_summary_en: parsed.translated_summary_en || summary,
          sentiment: parsed.sentiment || sentiment
        };
      }
    } catch (err) {
      console.warn('[Translator] Gemini REST API call failed, falling back:', err.message);
    }
  }

  return {
    detected_language: detectedLang,
    translated_title_en: headline,
    translated_summary_en: summary,
    sentiment
  };
}

module.exports = {
  detectLanguage,
  detectSentiment,
  processMultilingualArticle
};
