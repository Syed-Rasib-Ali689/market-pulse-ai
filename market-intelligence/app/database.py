import logging
from motor.motor_asyncio import AsyncIOMotorClient
from app.config import settings

logger = logging.getLogger(__name__)

class Database:
    client: AsyncIOMotorClient | None = None

db = Database()

async def connect_to_mongo():
    """
    Establish a connection to the MongoDB cluster.
    """
    try:
        db.client = AsyncIOMotorClient(settings.mongodb_uri)
        logger.info("Connected to MongoDB")
    except Exception as e:
        logger.error(f"Failed to connect to MongoDB: {e}")
        raise e

async def close_mongo_connection():
    """
    Close the MongoDB connection.
    """
    if db.client:
        db.client.close()
        logger.info("MongoDB connection closed")

def get_database():
    """
    Get the Motor database instance.
    """
    if db.client is None:
        raise ConnectionError("MongoDB client is not initialized.")
    return db.client[settings.db_name]
