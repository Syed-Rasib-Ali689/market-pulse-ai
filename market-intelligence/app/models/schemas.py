from pydantic import BaseModel, Field, HttpUrl
from typing import Optional, List
from datetime import datetime

# --- Responses ---

class IngestResponse(BaseModel):
    """Schema for data ingestion endpoint response."""
    status: str = Field(description="Status of the request (e.g., success, error)")
    message: str = Field(description="Message detailing the background task initiation")

class KeywordCount(BaseModel):
    """Schema representing keyword occurences."""
    word: str
    count: int

class TrendsResponse(BaseModel):
    """Schema for trends endpoint response."""
    keywords: List[KeywordCount]

class InsightsResponse(BaseModel):
    """Schema for sentiment insights."""
    positive: str
    negative: str
    neutral: str

class ProcessedArticle(BaseModel):
    """Schema for a fully processed article from DB."""
    title: str
    sentiment: str
    keywords: List[str]
    score: float
    trend_score: int
    category: str
    processed_at: datetime
    
    class Config:
        from_attributes = True

class SearchResponse(BaseModel):
    """Schema for search response."""
    results: List[ProcessedArticle]
    total_pages: int
    current_page: int

class DailyCount(BaseModel):
    """Articles per day count."""
    date: str
    count: int

class AnalyticsSummaryResponse(BaseModel):
    """Schema containing global analytics summary."""
    total_articles_ingested: int
    sentiment_distribution: InsightsResponse
    top_trending_topics: List[str]
    articles_per_day: List[DailyCount]
    average_trend_score: float

# --- Domain DB models for references ---

class RawArticleDocument(BaseModel):
    """Schema for the MongoDB raw_data collection items."""
    title: str
    source: str
    published_at: datetime
    content: str
    category: str
    url: str
    ingested_at: datetime

class ProcessedArticleDocument(BaseModel):
    """Schema for the MongoDB processed_data collection items."""
    title: str
    sentiment: str
    keywords: List[str]
    score: float
    trend_score: int
    category: str
    processed_at: datetime

# --- Research Report Models ---

class ChatRequest(BaseModel):
    """Schema for Natural Language research query."""
    query: str

class DateRange(BaseModel):
    """Schema for date range."""
    from_date: str
    to_date: str

class ReportHeader(BaseModel):
    """Header of the research report."""
    title: str
    query: str
    topic: str
    generated_at: str
    report_id: str
    data_freshness: str

class ExecutiveSummary(BaseModel):
    """Executive summary of the research report."""
    headline: str
    overview: str
    confidence: str
    confidence_score: float
    verdict: str

class SentimentItem(BaseModel):
    """Count, percentage, and label for a sentiment."""
    count: int
    percentage: str
    label: str

class SentimentBreakdown(BaseModel):
    """Breakdown of sentiment."""
    positive: SentimentItem
    negative: SentimentItem
    neutral: SentimentItem

class SentimentAnalysis(BaseModel):
    """Sentiment analysis section."""
    overall: str
    breakdown: SentimentBreakdown
    sentiment_bar: str

class TrendAnalysis(BaseModel):
    """Trend analysis section."""
    direction: str
    direction_icon: str
    peak_date: str
    peak_articles: int
    trend_summary: str

class KeywordItem(BaseModel):
    """Keyword details."""
    rank: int
    keyword: str
    frequency: int
    trend: str

class TopKeywords(BaseModel):
    """Top keywords section."""
    title: str
    keywords: List[KeywordItem]

class TimelineEntry(BaseModel):
    """Daily timeline entry."""
    date: str
    day: str
    article_count: int
    dominant_sentiment: str
    top_keyword: str
    bar: str

class Timeline(BaseModel):
    """Timeline section."""
    title: str
    entries: List[TimelineEntry]

class ArticleItem(BaseModel):
    """Article item representation."""
    no: int
    title: str
    source: str
    published_at: str
    sentiment: str
    sentiment_score: float
    keywords: List[str]
    url: str

class Articles(BaseModel):
    """Articles section."""
    title: str
    total: int
    showing: int
    items: List[ArticleItem]

class Insights(BaseModel):
    """Insights and recommendations."""
    title: str
    key_finding: str
    trend_direction: str
    peak_insight: str
    keyword_insight: str
    sentiment_insight: str
    recommendation: str

class ReportMetadata(BaseModel):
    """Metadata of the report execution."""
    sources_analyzed: int
    date_range: str
    data_source: str
    processing_time_ms: int
    api_version: str

class CompleteReport(BaseModel):
    """The fully assembled research report object."""
    header: ReportHeader
    executive_summary: ExecutiveSummary
    sentiment_analysis: SentimentAnalysis
    trend_analysis: TrendAnalysis
    top_keywords: TopKeywords
    timeline: Timeline
    articles: Articles
    insights: Insights
    metadata: ReportMetadata

class ResearchResponse(BaseModel):
    """Final wrapped response."""
    status: str
    report: CompleteReport
