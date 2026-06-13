from functools import lru_cache
from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    app_env: str = "production"
    backend_cors_origins: str = "http://localhost:3000,http://localhost,http://localhost:8080"
    llm_provider: str = "fallback"
    ollama_base_url: str = "http://localhost:11434"
    ollama_model: str = "qwen2.5:3b-instruct-q4_K_M"
    interview_max_context_items: int = 200
    redis_url: str = "redis://redis:6379/0"
    redis_session_ttl_seconds: int = 86400

    @property
    def cors_origins(self) -> list[str]:
        return [x.strip() for x in self.backend_cors_origins.split(",") if x.strip()]


@lru_cache
def get_settings() -> Settings:
    return Settings()
