from fastapi import APIRouter, BackgroundTasks, HTTPException, Query
from typing import Optional
import logging
from app.models.schemas import IngestResponse
from app.services.news_fetcher import fetch_news_and_store
from app.services.processor import process_raw_data

router = APIRouter(prefix="/ingest", tags=["ingestion"])
logger = logging.getLogger(__name__)

async def run_pipeline(topic: Optional[str] = None):
    """Background task to fetch news and immediately process it."""
    try:
        articles_fetched = await fetch_news_and_store(topic)
        logger.info(f"Pipeline fetch phase complete. {articles_fetched} fetched.")
        
        articles_processed = await process_raw_data()
        logger.info(f"Pipeline process phase complete. {articles_processed} processed.")
    except Exception as e:
        logger.error(f"Error in background ingestion pipeline: {str(e)}", exc_info=True)

@router.post("", response_model=IngestResponse)
async def ingest_data(background_tasks: BackgroundTasks, topic: Optional[str] = Query(None, description="Optional custom topic to ingest (e.g. 'stocks', 'Apple')")):
    """
    Trigger data fetch from News API and run processing pipeline.
    The work runs in the background.
    """
    background_tasks.add_task(run_pipeline, topic)
    return IngestResponse(
        status="success",
        message="Ingestion process started in the background."
    )
