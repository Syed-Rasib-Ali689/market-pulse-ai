import logging
import os
from contextlib import asynccontextmanager
from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse, FileResponse
from fastapi.staticfiles import StaticFiles
from fastapi.middleware.cors import CORSMiddleware
from app.config import settings
from app.database import connect_to_mongo, close_mongo_connection
from app.routers import ingest, trends, insights, search, analytics, research

# Ensure logs directory exists
os.makedirs("logs", exist_ok=True)
logging.basicConfig(
    level=getattr(logging, settings.log_level.upper(), logging.INFO),
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s',
    handlers=[
        logging.FileHandler("logs/app.log"),
        logging.StreamHandler()
    ]
)
logger = logging.getLogger(__name__)

@asynccontextmanager
async def lifespan(app: FastAPI):
    """
    Handles application startup and shutdown events.
    Sets up MongoDB connection and tears it down reliably.
    """
    logger.info("Application starting up...")
    await connect_to_mongo()
    yield
    logger.info("Application shutting down...")
    await close_mongo_connection()

app = FastAPI(
    title="AI-Powered Market Intelligence & Trend Analytics Platform",
    description="Backend service for fetching, processing, and analyzing market trends.",
    version="1.0.0",
    lifespan=lifespan
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    """
    Global exception handler to capture all unhandled errors, log them,
    and return a clean JSON response.
    """
    logger.error(f"Unhandled server error at {request.url.path}: {str(exc)}", exc_info=True)
    return JSONResponse(
        status_code=500,
        content={"detail": "Internal Server Error"}
    )

# Include API Routers
app.include_router(ingest.router)
app.include_router(trends.router)
app.include_router(insights.router)
app.include_router(search.router)
app.include_router(analytics.router)
app.include_router(research.router)

@app.get("/health", tags=["Health"], summary="Health Check API")
async def health_check():
    """Returns a simple status json to confirm the app is alive."""
    return {"status": "ok", "service": "market-intelligence-api", "version": "1.0.0"}

# Mount the static directory for CSS/JS
os.makedirs("static", exist_ok=True)
app.mount("/static", StaticFiles(directory="static"), name="static")

@app.get("/", tags=["UI"], summary="Web Application UI")
async def serve_ui():
    """Serves the frontend SPA."""
    if not os.path.exists("static/index.html"):
        return {"error": "UI not built yet."}
    return FileResponse("static/index.html")
