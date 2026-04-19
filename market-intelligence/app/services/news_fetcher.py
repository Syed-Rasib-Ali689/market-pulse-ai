import httpx
import logging
from datetime import datetime, timezone
from app.config import settings
from app.database import get_database

logger = logging.getLogger(__name__)

CATEGORIES = ["business", "technology", "science"]

async def _process_and_store_articles(articles: list, category: str, raw_collection) -> int:
    ingested = 0
    for article in articles:
        # Clean/normalize data
        title = article.get("title")
        content = article.get("content") or article.get("description")
        published_at_str = article.get("publishedAt")
        source_name = article.get("source", {}).get("name")
        url_src = article.get("url")
        
        if not title or not content:
            continue # Skip articles without title or content/desc
            
        # Fix dates
        try:
            if isinstance(published_at_str, str):
                published_at = datetime.fromisoformat(published_at_str.replace('Z', '+00:00'))
            else:
                published_at = datetime.now(timezone.utc)
        except (ValueError, TypeError, AttributeError):
            published_at = datetime.now(timezone.utc)
        
        # Store
        raw_doc = {
            "title": title,
            "source": source_name or "Unknown",
            "published_at": published_at,
            "content": content,
            "category": category,
            "url": url_src or "",
            "ingested_at": datetime.now(timezone.utc)
        }
        
        await raw_collection.insert_one(raw_doc)
        ingested += 1
    return ingested

async def fetch_news_and_store(topic: str = None) -> int:
    """
    Fetches top headlines for business, technology, and science from News API.
    If 'topic' is provided, fetches everything related to that specific topic instead.
    Normalizes data, removes nulls, fixes dates, and stores in raw_data MongoDB collection.
    
    Returns:
        int: Number of articles successfully ingested.
    """
    db = get_database()
    raw_collection = db["raw_data"]
    
    logger.info(f"fetch_news_and_store called with topic: {topic}")
    
    articles_ingested = 0
    headers = {"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36"}
    
    async with httpx.AsyncClient(headers=headers) as client:
        if topic:
            url = "https://newsapi.org/v2/everything"
            try:
                response = await client.get(
                    url,
                    params={
                        "q": topic,
                        "language": "en",
                        "apiKey": settings.news_api_key,
                        "sortBy": "publishedAt",
                        "pageSize": 50
                    }
                )
                response.raise_for_status()
                data = response.json()
                
                if data.get("status") != "ok":
                    logger.error(f"Error fetching from News API for topic {topic}: {data.get('message')}")
                else:
                    articles = data.get("articles", [])
                    articles_ingested += await _process_and_store_articles(articles, "custom", raw_collection)
            except Exception as e:
                logger.error(f"Failed to fetch or store news for topic {topic}: {str(e)}", exc_info=True)
        else:
            url = "https://newsapi.org/v2/top-headlines"
            for category in CATEGORIES:
                try:
                    response = await client.get(
                        url,
                        params={
                            "category": category,
                            "language": "en",
                            "apiKey": settings.news_api_key,
                            "pageSize": 20
                        }
                    )
                    response.raise_for_status()
                    data = response.json()
                    
                    if data.get("status") != "ok":
                        logger.error(f"Error fetching from News API for category {category}: {data.get('message')}")
                        continue
                        
                    articles = data.get("articles", [])
                    articles_ingested += await _process_and_store_articles(articles, category, raw_collection)
                except Exception as e:
                    logger.error(f"Failed to fetch or store news for category {category}: {str(e)}", exc_info=True)

    logger.info(f"Ingested {articles_ingested} articles successfully.")
    return articles_ingested
