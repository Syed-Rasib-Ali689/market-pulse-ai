import time
import logging
from fastapi import APIRouter, Query, HTTPException

from app.config import settings
from app.models.schemas import ChatRequest, ResearchResponse
from app.services.nlp_extractor import extract_topic
from app.services.research_service import (
    search_topic_in_db,
    fetch_fresh_news,
    build_research_report,
)

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/research", tags=["Research"])


@router.post("/chat", response_model=ResearchResponse, summary="Natural Language Research Chat")
async def research_chat(body: ChatRequest):
    """
    Accepts a natural language query, extracts the topic,
    searches the database and News API, then returns a
    fully structured research report.
    """
    start_time = time.time()

    if not body.query or not body.query.strip():
        raise HTTPException(status_code=400, detail="Query cannot be empty.")

    logger.info(f"Research chat request received: '{body.query}'")

    # Step 1 — Extract topic
    topic = extract_topic(body.query)
    if not topic:
        raise HTTPException(status_code=400, detail="Could not extract a meaningful topic from the query.")

    logger.info(f"Extracted topic: '{topic}'")

    # Step 2 — Search DB
    try:
        db_articles = await search_topic_in_db(topic, days=7)
        logger.info(f"Found {len(db_articles)} articles in DB for topic '{topic}'")
    except Exception as exc:
        logger.error(f"DB search failed: {exc}")
        db_articles = []

    # Step 3 — Fetch fresh if insufficient
    data_source = "Database"
    if len(db_articles) < 5:
        logger.info("Insufficient DB results — fetching from News API")
        try:
            fresh = await fetch_fresh_news(topic, settings.news_api_key, days=7)
            db_articles.extend(fresh)
            data_source = "News API"
            logger.info(f"Fetched {len(fresh)} fresh articles from News API")
        except Exception as exc:
            logger.error(f"News API fetch failed: {exc}")

    # Step 4 — Build report
    try:
        report = await build_research_report(
            query=body.query,
            topic=topic,
            articles=db_articles,
            days=7,
            start_time=start_time,
            data_source=data_source,
            limit=20,
        )
    except Exception as exc:
        logger.error(f"Report generation failed: {exc}", exc_info=True)
        raise HTTPException(status_code=500, detail="Failed to generate research report.")

    logger.info(f"Report generated in {int((time.time() - start_time) * 1000)}ms")
    return ResearchResponse(status="completed", report=report)


@router.get("", response_model=ResearchResponse, summary="Direct Topic Research")
async def research_by_topic(
    topic: str = Query(..., description="Topic to research"),
    days: int = Query(7, ge=1, le=30, description="Number of days to look back"),
    page: int = Query(1, ge=1, description="Page number"),
    limit: int = Query(20, ge=1, le=100, description="Articles per page"),
):
    """
    Accepts a topic directly via query params, searches the database
    and News API, then returns a fully structured research report.
    """
    start_time = time.time()

    topic = topic.strip().lower()
    if not topic:
        raise HTTPException(status_code=400, detail="Topic cannot be empty.")

    logger.info(f"Direct research request: topic='{topic}', days={days}")

    # Step 1 — Search DB
    try:
        db_articles = await search_topic_in_db(topic, days=days)
        logger.info(f"Found {len(db_articles)} articles in DB for topic '{topic}'")
    except Exception as exc:
        logger.error(f"DB search failed: {exc}")
        db_articles = []

    # Step 2 — Fetch fresh if insufficient
    data_source = "Database"
    if len(db_articles) < 5:
        logger.info("Insufficient DB results — fetching from News API")
        try:
            fresh = await fetch_fresh_news(topic, settings.news_api_key, days=days)
            db_articles.extend(fresh)
            data_source = "News API"
            logger.info(f"Fetched {len(fresh)} fresh articles from News API")
        except Exception as exc:
            logger.error(f"News API fetch failed: {exc}")

    # Step 3 — Paginate
    offset = (page - 1) * limit
    paged_articles = db_articles[offset : offset + limit]

    # Step 4 — Build report
    try:
        report = await build_research_report(
            query=topic,
            topic=topic,
            articles=paged_articles,
            days=days,
            start_time=start_time,
            data_source=data_source,
            limit=limit,
        )
    except Exception as exc:
        logger.error(f"Report generation failed: {exc}", exc_info=True)
        raise HTTPException(status_code=500, detail="Failed to generate research report.")

    logger.info(f"Report generated in {int((time.time() - start_time) * 1000)}ms")
    return ResearchResponse(status="completed", report=report)
