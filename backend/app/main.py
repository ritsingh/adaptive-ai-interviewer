from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import ORJSONResponse
from app.api.routes import router
from app.core.config import get_settings
from app.repositories.session_repository import session_repository

settings = get_settings()

app = FastAPI(title="NavGurukul AI Interviewer API", version="1.1.0", default_response_class=ORJSONResponse)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(router)


@app.get("/health")
def health():
    return {"status": "ok", "service": "backend"}


@app.get("/ready")
async def ready():
    return {"status": "ready", "llm_provider": settings.llm_provider, "redis": await session_repository.ping()}
