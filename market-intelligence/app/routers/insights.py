from fastapi import APIRouter, HTTPException
import logging
from app.models.schemas import InsightsResponse
from app.services.analyzer import get_sentiment_insights

router = APIRouter(prefix="/insights", tags=["insights"])
logger = logging.getLogger(__name__)

@router.get("", response_model=InsightsResponse)
async def get_insights():
    """
    Aggregated sentiment breakdown.
    """
    try:
        insights = await get_sentiment_insights()
        return InsightsResponse(**insights)
    except Exception as e:
        logger.error(f"Error retrieving insights: {str(e)}", exc_info=True)
        raise HTTPException(status_code=500, detail="Internal Server Error")
