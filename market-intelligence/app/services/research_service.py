import httpx
import logging
import time
from typing import List, Dict, Any
from datetime import datetime, timedelta, timezone
from collections import Counter

from app.database import get_database
from app.config import settings
from app.models.schemas import CompleteReport, ReportHeader, ExecutiveSummary, SentimentAnalysis, SentimentBreakdown, SentimentItem, TrendAnalysis, TopKeywords, KeywordItem, Timeline, TimelineEntry, Articles, ArticleItem, Insights, ReportMetadata

logger = logging.getLogger(__name__)

def generate_report_id() -> str:
    """Generates a unique report ID based on current time."""
    now = datetime.now()
    return f"RPT-{now.strftime('%Y%m%d-%H%M%S')}"

def generate_headline(topic: str, sentiment: str, total: int) -> str:
    """Generates an executive headline."""
    return f"{topic.title()} shows {sentiment.upper()} momentum with {total} articles analyzed"

def generate_overview(topic: str, total: int, days: int, trend: str, sentiment: str, peak_date: str) -> str:
    """Generates a brief textual overview."""
    return f"Based on {total} articles from the last {days} days, {topic} is showing a {trend} trend with predominantly {sentiment} coverage. Peak activity was observed on {peak_date}."

def get_confidence_label(score: float) -> str:
    """Returns a textual confidence label based on numeric score."""
    if score >= 0.8: return "HIGH"
    if score >= 0.5: return "MEDIUM"
    return "LOW"

def get_verdict(trend: str, sentiment: str) -> str:
    """Returns a combined verdict string."""
    trend = trend.lower()
    sentiment = sentiment.lower()
    if trend == "rising" and sentiment == "positive": return "📈 TRENDING UP"
    if trend == "rising" and sentiment == "negative": return "⚠️ TRENDING — NEGATIVE"
    if trend == "stable" and sentiment == "positive": return "➡️ STABLE POSITIVE"
    if trend == "stable" and sentiment == "negative": return "⚠️ STABLE — MONITOR"
    return "📉 DECLINING"

def generate_sentiment_bar(positive_pct: int) -> str:
    """Generates a textual progress bar for sentiment."""
    filled = round(positive_pct / 10)
    return "█" * filled + "░" * (10 - filled) + f" {positive_pct}% Positive"

def get_day_name(date_str: str) -> str:
    """Converts a date string to a day name."""
    try:
        dt = datetime.strptime(date_str, "%Y-%m-%d")
        return dt.strftime("%A")
    except ValueError:
        return "Unknown"

def generate_timeline_bar(count: int) -> str:
    """Generates a small bar representing count."""
    blocks = min(count, 10) # scale to 10 max
    return "█" * blocks + f" {count} articles"

def generate_keyword_insight(keywords: List[KeywordItem]) -> str:
    """Creates a text insight summarizing top keywords."""
    if not keywords: return "No dominant keywords detected."
    kw1 = keywords[0].keyword
    kw2 = keywords[1].keyword if len(keywords) > 1 else ""
    if kw2:
        return f"'{kw1}' and '{kw2}' are the most discussed topics showing interest."
    return f"'{kw1}' is the most discussed topic."

def generate_sentiment_insight(positive_pct: int) -> str:
    """Creates insight regarding sentiment distribution."""
    if positive_pct >= 60: return f"{positive_pct}% positive sentiment indicates optimistic market coverage."
    if positive_pct >= 40: return f"{positive_pct}% positive sentiment indicates mixed market coverage."
    return f"{positive_pct}% positive sentiment indicates concerning market coverage."

def generate_final_recommendation(trend: str, sentiment: str) -> str:
    """Generates the concluding recommendation text."""
    trend = trend.lower()
    sentiment = sentiment.lower()
    if trend == "rising" and sentiment == "positive":
        return "🟢 HIGH RESEARCH VALUE — Positive momentum detected. This topic is actively covered with growing interest."
    if trend == "rising" and sentiment == "negative":
        return "🔴 MONITOR CLOSELY — Negative sentiment rising. Situation needs close observation."
    if trend == "stable" and sentiment == "positive":
        return "🟡 STABLE COVERAGE — Consistent positive reporting. Good for background research."
    if trend == "stable" and sentiment == "negative":
        return "🟠 CONCERNING TREND — Stable but negative coverage. Consider deeper analysis."
    return "⚪ DECLINING INTEREST — Coverage dropping. Consider searching related topics."

def calculate_processing_time(start_time: float) -> int:
    """Calculates elapsed time in milliseconds."""
    return int((time.time() - start_time) * 1000)

def calculate_trend_direction(timeline_entries: List[Dict]) -> str:
    """Calculates if articles are rising, falling, or stable based on timeline."""
    if not timeline_entries: return "stable"
    mid = len(timeline_entries) // 2
    if mid == 0: return "stable"
    
    first_half = sum(e["article_count"] for e in timeline_entries[:mid])
    second_half = sum(e["article_count"] for e in timeline_entries[mid:])
    
    if first_half == 0 and second_half > 0: return "rising"
    if first_half == 0: return "stable"
    
    growth = (second_half - first_half) / first_half
    if growth >= 0.2: return "rising"
    if growth <= -0.2: return "falling"
    return "stable"

async def search_topic_in_db(topic: str, days: int) -> List[Dict[str, Any]]:
    """Searches MongoDB for previously processed articles."""
    db = get_database()
    limit_date = datetime.now(timezone.utc) - timedelta(days=days)
    
    query = {
        "$and": [
            {"processed_at": {"$gte": limit_date}},
            {"$or": [
                {"title": {"$regex": topic, "$options": "i"}},
                {"keywords": {"$in": [topic]}},
                {"category": {"$regex": topic, "$options": "i"}}
            ]}
        ]
    }
    
    cursor = db.processed_data.find(query).sort("processed_at", -1)
    articles = await cursor.to_list(length=None)
    return articles

async def fetch_fresh_news(topic: str, news_api_key: str, days: int = 7) -> List[Dict[str, Any]]:
    """Fetches missing articles from News API and inputs to DB."""
    if not news_api_key:
        logger.warning("No News API key configured.")
        return []
        
    url = "https://newsapi.org/v2/everything"
    from_date = (datetime.now() - timedelta(days=days)).strftime("%Y-%m-%d")
    params = {
        "q": topic,
        "from": from_date,
        "sortBy": "relevancy",
        "apiKey": news_api_key,
        "language": "en"
    }
    
    try:
        async with httpx.AsyncClient() as client:
            resp = await client.get(url, params=params, timeout=10.0)
            resp.raise_for_status()
            data = resp.json()
    except Exception as e:
        logger.error(f"Error fetching news for topic '{topic}': {e}")
        return []
        
    raw_articles = data.get("articles", [])
    
    db = get_database()
    processed = []
    now = datetime.now(timezone.utc)
    
    for item in raw_articles:
        title = item.get("title") or ""
        content = item.get("content") or item.get("description") or ""
        url_link = item.get("url") or ""
        published_at_str = item.get("publishedAt")
        
        if not title: continue
        
        try:
            pub_date = datetime.fromisoformat(published_at_str.replace("Z", "+00:00"))
        except:
            pub_date = now

        # Simple mock sentiment categorization
        sentiment_score = 0.5
        sentiment_label = "neutral"
        if "good" in content.lower() or "positive" in content.lower() or "growth" in content.lower():
            sentiment_score, sentiment_label = 0.8, "positive"
        elif "bad" in content.lower() or "negative" in content.lower() or "drop" in content.lower():
            sentiment_score, sentiment_label = 0.2, "negative"
            
        topics = [topic] + [w for w in title.lower().split() if len(w) > 5][:2]
            
        proc_article = {
            "title": title,
            "source": item.get("source", {}).get("name", "Unknown"),
            "url": url_link,
            "published_at": pub_date,
            "processed_at": now,
            "sentiment": sentiment_label,
            "sentiment_score": sentiment_score,
            "keywords": list(set(topics)),
            "category": "news",
            "score": sentiment_score
        }
        processed.append(proc_article)
        
    if processed:
        try:
            await db.processed_data.insert_many(processed)
        except Exception as e:
            logger.error(f"Error saving to DB: {e}")
            
    return processed

async def build_research_report(query: str, topic: str, articles: List[Dict[str, Any]], days: int, start_time: float, data_source: str = "Database", limit: int = 10) -> CompleteReport:
    """Assembles all components into the final structured response."""
    total_articles = len(articles)
    if total_articles == 0:
        articles = [] # Ensure validity
        
    # Calculate sentiments
    sentiments = [a.get("sentiment", "neutral").lower() for a in articles]
    counts = Counter(sentiments)
    pos_count = counts.get("positive", 0)
    neg_count = counts.get("negative", 0)
    neu_count = counts.get("neutral", 0)
    
    pos_pct = round((pos_count / total_articles) * 100) if total_articles else 0
    neg_pct = round((neg_count / total_articles) * 100) if total_articles else 0
    neu_pct = round((neu_count / total_articles) * 100) if total_articles else 0
    
    if pos_pct >= max(neg_pct, neu_pct):
        overall_sentiment = "positive"
    elif neg_pct >= neu_pct:
        overall_sentiment = "negative"
    else:
        overall_sentiment = "neutral"
    
    # Timeline
    timeline_dict = {}
    for a in articles:
        date_obj = a.get("published_at")
        if isinstance(date_obj, str):
            try:
                date_obj = datetime.fromisoformat(date_obj.replace('Z', '+00:00'))
            except:
                date_obj = datetime.now()
        elif date_obj is None:
            date_obj = datetime.now()
            
        d_str = date_obj.strftime("%Y-%m-%d")
        if d_str not in timeline_dict:
            timeline_dict[d_str] = {"count": 0, "sentiments": [], "keywords": []}
        timeline_dict[d_str]["count"] += 1
        timeline_dict[d_str]["sentiments"].append(a.get("sentiment", "neutral").lower())
        timeline_dict[d_str]["keywords"].extend(a.get("keywords", []))
        
    sorted_dates = sorted(timeline_dict.keys())
    
    timeline_entries = []
    peak_date = sorted_dates[-1] if sorted_dates else datetime.now().strftime("%Y-%m-%d")
    peak_count = 0
    
    for d in sorted_dates:
        c = timeline_dict[d]["count"]
        if c > peak_count:
            peak_count = c
            peak_date = d
            
        dom_sent = Counter(timeline_dict[d]["sentiments"]).most_common(1)
        dom_sent = dom_sent[0][0] if dom_sent else "neutral"
        
        top_kw = Counter(timeline_dict[d]["keywords"]).most_common(1)
        top_kw = top_kw[0][0] if top_kw else topic
        
        timeline_entries.append({
            "date": d,
            "day": get_day_name(d),
            "article_count": c,
            "dominant_sentiment": dom_sent,
            "top_keyword": top_kw,
            "bar": generate_timeline_bar(c)
        })
        
    trend_direction = calculate_trend_direction(timeline_entries)
    
    # Keywords
    all_kw = []
    for a in articles:
        all_kw.extend(a.get("keywords", []))
    top_kws = Counter(all_kw).most_common(5)
    
    kw_items = []
    for idx, (kw, freq) in enumerate(top_kws):
        direction = "📈 rising" if trend_direction == "rising" else ("📉 falling" if trend_direction == "falling" else "➡️ stable")
        kw_items.append(KeywordItem(rank=idx+1, keyword=kw, frequency=freq, trend=direction))

    confidence_score = min(total_articles / 50.0, 1.0)
    
    # Articles Output
    article_items = []
    for idx, a in enumerate(articles[:limit]):
        pub_at = a.get("published_at")
        if isinstance(pub_at, datetime):
            pub_str = pub_at.strftime("%Y-%m-%d %H:%M:%S")
        else:
            pub_str = str(pub_at)
            
        sent = a.get("sentiment", "neutral").lower()
        sent_label = "✅ Positive" if sent == "positive" else ("❌ Negative" if sent == "negative" else "➖ Neutral")
        
        article_items.append(ArticleItem(
            no=idx+1,
            title=a.get("title", ""),
            source=a.get("source", "Unknown"),
            published_at=pub_str,
            sentiment=sent_label,
            sentiment_score=a.get("sentiment_score", 0.5),
            keywords=a.get("keywords", []),
            url=a.get("url", "")
        ))

    now_str = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    start_date = (datetime.now() - timedelta(days=days)).strftime("%Y-%m-%d")
    end_date = datetime.now().strftime("%Y-%m-%d")

    report = CompleteReport(
        header=ReportHeader(
            title=f"Research Report: {topic.title()}",
            query=query,
            topic=topic,
            generated_at=now_str,
            report_id=generate_report_id(),
            data_freshness="live" if data_source == "News API" else "database"
        ),
        executive_summary=ExecutiveSummary(
            headline=generate_headline(topic, overall_sentiment, total_articles),
            overview=generate_overview(topic, total_articles, days, trend_direction, overall_sentiment, peak_date),
            confidence=get_confidence_label(confidence_score),
            confidence_score=confidence_score,
            verdict=get_verdict(trend_direction, overall_sentiment)
        ),
        sentiment_analysis=SentimentAnalysis(
            overall=overall_sentiment.upper(),
            breakdown=SentimentBreakdown(
                positive=SentimentItem(count=pos_count, percentage=f"{pos_pct}%", label="✅ Positive"),
                negative=SentimentItem(count=neg_count, percentage=f"{neg_pct}%", label="❌ Negative"),
                neutral=SentimentItem(count=neu_count, percentage=f"{neu_pct}%", label="➖ Neutral")
            ),
            sentiment_bar=generate_sentiment_bar(pos_pct)
        ),
        trend_analysis=TrendAnalysis(
            direction=trend_direction.upper(),
            direction_icon="📈" if trend_direction == "rising" else ("📉" if trend_direction == "falling" else "➡️"),
            peak_date=peak_date,
            peak_articles=peak_count,
            trend_summary=f"Coverage is showing a {trend_direction} trend over the analysis period."
        ),
        top_keywords=TopKeywords(
            title="Most Discussed Keywords",
            keywords=kw_items
        ),
        timeline=Timeline(
            title="Daily Coverage Timeline",
            entries=[TimelineEntry(**e) for e in timeline_entries]
        ),
        articles=Articles(
            title="Source Articles",
            total=total_articles,
            showing=len(article_items),
            items=article_items
        ),
        insights=Insights(
            title="Key Insights & Recommendations",
            key_finding=f"{topic.title()} coverage indicates momentum with {overall_sentiment} sentiment.",
            trend_direction=f"{'📈' if trend_direction == 'rising' else ('📉' if trend_direction == 'falling' else '➡️')} {trend_direction.upper()}",
            peak_insight=f"Highest activity on {peak_date} with {peak_count} articles published",
            keyword_insight=generate_keyword_insight(kw_items),
            sentiment_insight=generate_sentiment_insight(pos_pct),
            recommendation=generate_final_recommendation(trend_direction, overall_sentiment)
        ),
        metadata=ReportMetadata(
            sources_analyzed=len(set(a.get("source") for a in articles)),
            date_range=f"{start_date} to {end_date}",
            data_source=data_source,
            processing_time_ms=calculate_processing_time(start_time),
            api_version="v1"
        )
    )
    
    return report
