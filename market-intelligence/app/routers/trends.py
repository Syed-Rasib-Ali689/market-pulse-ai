from fastapi import APIRouter, Query, HTTPException
import logging
from app.models.schemas import TrendsResponse, KeywordCount
from app.services.analyzer import get_trending_keywords

router = APIRouter(prefix="/trends", tags=["trends"])
logger = logging.getLogger(__name__)

@router.get("", response_model=TrendsResponse)
async def get_trends(
    days: int = Query(7, ge=1, le=30, description="Number of past days to analyze"),
    limit: int = Query(10, ge=1, le=100, description="Max keywords to return")
):
    """
    Return top trending keywords from the last N days.
    """
    try:
        trends = await get_trending_keywords(days=days, limit=limit)
        keywords_resp = [KeywordCount(**item) for item in trends]
        return TrendsResponse(keywords=keywords_resp)
    except Exception as e:
        logger.error(f"Error retrieving trends: {str(e)}", exc_info=True)
        raise HTTPException(status_code=500, detail="Internal Server Error")
