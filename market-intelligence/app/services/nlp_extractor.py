import string
import logging

logger = logging.getLogger(__name__)

FILLER_WORDS = {
    "tell me about", "what is", "research", "find", "show me", 
    "latest", "news about", "information on", "i want to know about",
    "what are", "give me", "search for", "about", "latest news"
}

STOPWORDS = {
    "the", "a", "an", "is", "are", "was", "were", "will", "be", "been",
    "of", "in", "to", "and", "or", "on", "for", "with"
}

def extract_topic(query: str) -> str:
    """
    Extracts the core topic from a natural language query by removing
    filler words, stopwords, and punctuation.
    """
    if not query:
        return ""
        
    query_lower = query.lower().strip()
    
    # Remove large phrase-based filler words first
    # Sort by length descending so longer phrases are removed before shorter ones
    sorted_fillers = sorted(FILLER_WORDS, key=len, reverse=True)
    for phrase in sorted_fillers:
        if phrase in query_lower:
            query_lower = query_lower.replace(phrase, " ")
            
    # Clean up punctuation
    translator = str.maketrans(string.punctuation, ' ' * len(string.punctuation))
    cleaned_query = query_lower.translate(translator)
    
    # Remove stopwords at word level
    words = cleaned_query.split()
    topic_words = [word for word in words if word not in STOPWORDS]
    
    final_topic = " ".join(topic_words).strip()
    
    logger.info(f"Extracted topic '{final_topic}' from query '{query}'")
    return final_topic
