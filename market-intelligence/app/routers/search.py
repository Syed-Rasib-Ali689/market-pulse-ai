from fastapi import APIRouter, Query, HTTPException
import logging
from app.models.schemas import SearchResponse, ProcessedArticle
from app.services.analyzer import search_articles

router = APIRouter(prefix="/search", tags=["search"])
logger = logging.getLogger(__name__)

@router.get("", response_model=SearchResponse)
async def search(
    q: str = Query(..., description="Keyword or title to search for"),
    page: int = Query(1, ge=1, description="Page number"),
    limit: int = Query(10, ge=1, le=100, description="Items per page")
):
    """
    Full-text search in processed_data, fetching matching articles with sentiment + keywords.
    """
    try:
        results, total_pages = await search_articles(query=q, page=page, limit=limit)
        articles = [ProcessedArticle(**item) for item in results]
        return SearchResponse(
            results=articles,
            total_pages=total_pages,
            current_page=page
        )
    except Exception as e:
        logger.error(f"Error in search: {str(e)}", exc_info=True)
        raise HTTPException(status_code=500, detail="Internal Server Error")
