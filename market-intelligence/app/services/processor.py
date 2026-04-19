import logging
from datetime import datetime, timezone
from textblob import TextBlob
import re
from typing import List, Tuple
from app.database import get_database

logger = logging.getLogger(__name__)

# Common stopwords to exclude from keyword extraction
STOPWORDS = set([
    "the", "and", "a", "to", "of", "in", "i", "is", "that", "it", "on", "you", 
    "this", "for", "but", "with", "are", "have", "be", "at", "or", "as", "was",
    "so", "if", "out", "not", "we", "he", "she", "they", "them", "their", "from",
    "by", "an", "all", "which", "will", "would", "can", "could", "has", "just"
])

def extract_keywords(text: str) -> List[str]:
    """
    Extract meaningful keywords from title + content.
    Simple approach: regex words, filtered by length and stop words, limit to 5.
    """
    words = re.findall(r'\b[a-zA-Z]{3,}\b', text.lower())
    filtered = [w for w in words if w not in STOPWORDS]
    # Count frequency and get top 5
    from collections import Counter
    counts = Counter(filtered)
    return [word for word, count in counts.most_common(5)]

def analyze_sentiment(text: str) -> Tuple[str, float]:
    """
    Returns sentiment string ('positive', 'negative', 'neutral') 
    and the raw TextBlob polarity score (-1.0 to 1.0).
    """
    blob = TextBlob(text)
    polarity = blob.sentiment.polarity
    
    if polarity > 0.1:
        sentiment = "positive"
    elif polarity < -0.1:
        sentiment = "negative"
    else:
        sentiment = "neutral"
        
    return sentiment, polarity

def calculate_trend_score(text: str, keywords: List[str]) -> int:
    """
    Calculates trend_score as keyword frequency count in the text.
    """
    text_lower = text.lower()
    score = sum(text_lower.count(kw) for kw in keywords)
    return score

async def process_raw_data():
    """
    Pulls recent unprocessed data from raw_data collection, 
    runs sentiment, keywords, and trend score extraction, 
    and puts it into processed_data.
    """
    db = get_database()
    raw_col = db["raw_data"]
    processed_col = db["processed_data"]
    
    # Simple strategy: Process items where process run hasn't marked them (we'll look at ingested recently)
    # Alternatively, just process all raw that are not in processed.
    # To keep it simple, we process the last 100 raw articles (or everything since last run based on unique ID or title)
    
    cursor = raw_col.find().sort("ingested_at", -1).limit(100)
    docs = await cursor.to_list(length=100)
    
    processed_count = 0
    for doc in docs:
        try:
            # Check if already processed by title
            exists = await processed_col.find_one({"title": doc["title"]})
            if exists:
                continue

            full_text = f"{doc['title']} {doc.get('content', '')}"
            keywords = extract_keywords(full_text)
            sentiment, score = analyze_sentiment(full_text)
            trend_score = calculate_trend_score(full_text, keywords)
            
            processed_doc = {
                "title": doc["title"],
                "sentiment": sentiment,
                "keywords": keywords,
                "score": round(score, 3), # Store the TextBlob polarity as score
                "trend_score": trend_score,
                "category": doc["category"],
                "processed_at": datetime.now(timezone.utc)
            }
            
            await processed_col.insert_one(processed_doc)
            processed_count += 1
            
        except Exception as e:
            logger.error(f"Error processing article '{doc.get('title')}': {str(e)}", exc_info=True)

    logger.info(f"Processed {processed_count} articles successfully.")
    return processed_count
