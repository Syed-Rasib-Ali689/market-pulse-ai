from fastapi import APIRouter, HTTPException
import logging
from app.models.schemas import AnalyticsSummaryResponse
from app.services.analyzer import get_analytics_summary

router = APIRouter(prefix="/analytics", tags=["analytics"])
logger = logging.getLogger(__name__)

@router.get("/summary", response_model=AnalyticsSummaryResponse)
async def get_summary():
    """
    Total articles ingested, sentiment dist, top trends, articles per day, avg score.
    """
    try:
        summary = await get_analytics_summary()
        return AnalyticsSummaryResponse(**summary)
    except Exception as e:
        logger.error(f"Error retrieving analytics summary: {str(e)}", exc_info=True)
        raise HTTPException(status_code=500, detail="Internal Server Error")
