import logging
from datetime import datetime, timezone, timedelta
from typing import List, Dict, Any, Tuple
from collections import Counter
from app.database import get_database

logger = logging.getLogger(__name__)

async def get_trending_keywords(days: int = 7, limit: int = 10) -> List[Dict[str, Any]]:
    """
    Aggregate most common keywords from the processed_data over the last N days.
    """
    db = get_database()
    col = db["processed_data"]
    
    cutoff_date = datetime.now(timezone.utc) - timedelta(days=days)
    pipeline = [
        {"$match": {"processed_at": {"$gte": cutoff_date}}},
        {"$unwind": "$keywords"},
        {"$group": {"_id": "$keywords", "count": {"$sum": 1}}},
        {"$sort": {"count": -1}},
        {"$limit": limit}
    ]
    
    cursor = col.aggregate(pipeline)
    results = await cursor.to_list(length=limit)
    
    return [{"word": r["_id"], "count": r["count"]} for r in results]

async def get_sentiment_insights() -> Dict[str, str]:
    """
    Get aggregated sentiment breakdown.
    """
    db = get_database()
    col = db["processed_data"]
    
    total_docs = await col.count_documents({})
    if total_docs == 0:
        return {"positive": "0%", "negative": "0%", "neutral": "0%"}
        
    pipeline = [
        {"$group": {"_id": "$sentiment", "count": {"$sum": 1}}}
    ]
    
    cursor = col.aggregate(pipeline)
    results = await cursor.to_list(length=None)
    
    counts = {"positive": 0, "negative": 0, "neutral": 0}
    for r in results:
        sentiment_type = r["_id"]
        if sentiment_type in counts:
            counts[sentiment_type] = r["count"]
            
    return {
        "positive": f"{int((counts['positive'] / total_docs) * 100)}%",
        "negative": f"{int((counts['negative'] / total_docs) * 100)}%",
        "neutral": f"{int((counts['neutral'] / total_docs) * 100)}%"
    }

async def search_articles(query: str, page: int = 1, limit: int = 10) -> Tuple[List[Dict[str, Any]], int]:
    """
    Full-text or regex search on processed data. Returns results and total pages.
    """
    db = get_database()
    col = db["processed_data"]
    
    # Case insensitive regex match for keywords or title
    search_filter = {
        "$or": [
            {"title": {"$regex": query, "$options": "i"}},
            {"keywords": {"$regex": query, "$options": "i"}}
        ]
    }
    
    total_count = await col.count_documents(search_filter)
    total_pages = (total_count + limit - 1) // limit
    
    skip = (page - 1) * limit
    cursor = col.find(search_filter).sort("processed_at", -1).skip(skip).limit(limit)
    
    results = await cursor.to_list(length=limit)
    return results, total_pages

async def get_analytics_summary() -> Dict[str, Any]:
    """
    Returns global analytics summary over the last 7 days.
    """
    db = get_database()
    raw_col = db["raw_data"]
    processed_col = db["processed_data"]
    
    total_ingested = await raw_col.count_documents({})
    sentiment_dist = await get_sentiment_insights()
    
    # Top 5 trends
    top_trends = await get_trending_keywords(days=7, limit=5)
    
    # Articles per day (last 7 days)
    cutoff_date = datetime.now(timezone.utc) - timedelta(days=7)
    pipeline_daily = [
        {"$match": {"processed_at": {"$gte": cutoff_date}}},
        {
            "$group": {
                "_id": {"$dateToString": {"format": "%Y-%m-%d", "date": "$processed_at"}},
                "count": {"$sum": 1}
            }
        },
        {"$sort": {"_id": 1}}
    ]
    cursor_daily = processed_col.aggregate(pipeline_daily)
    daily_results = await cursor_daily.to_list(length=7)
    
    articles_per_day = [{"date": r["_id"], "count": r["count"]} for r in daily_results]
    
    # Average trend score
    pipeline_avg = [
        {"$group": {"_id": None, "avg_score": {"$avg": "$trend_score"}}}
    ]
    cursor_avg = processed_col.aggregate(pipeline_avg)
    avg_results = await cursor_avg.to_list(length=1)
    
    avg_trend_score = 0.0
    if avg_results and avg_results[0].get("avg_score") is not None:
        avg_trend_score = round(avg_results[0]["avg_score"], 2)
        
    return {
        "total_articles_ingested": total_ingested,
        "sentiment_distribution": sentiment_dist,
        "top_trending_topics": [t["word"] for t in top_trends],
        "articles_per_day": articles_per_day,
        "average_trend_score": avg_trend_score
    }
