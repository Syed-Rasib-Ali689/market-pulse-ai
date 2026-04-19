from pydantic_settings import BaseSettings, SettingsConfigDict
from typing import Optional

class Settings(BaseSettings):
    """
    Configuration settings for the application.
    Loaded from environment variables or .env file.
    """
    news_api_key: str = ""
    mongodb_uri: str = "mongodb://localhost:27017"
    db_name: str = "market_intelligence"
    log_level: str = "INFO"

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore"
    )

settings = Settings()
