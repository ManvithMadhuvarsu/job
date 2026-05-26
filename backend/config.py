from pydantic_settings import BaseSettings, SettingsConfigDict
from functools import lru_cache


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    ollama_base_url: str = "http://localhost:11434"
    ollama_generation_model: str = "llama3.2:3b"
    ollama_embedding_model: str = "nomic-embed-text:latest"
    database_url: str = "sqlite+aiosqlite:///./jobradar.db"
    search_interval_minutes: int = 30
    log_level: str = "INFO"
    cors_origins: str = "http://localhost:5173"


@lru_cache
def get_settings() -> Settings:
    return Settings()
