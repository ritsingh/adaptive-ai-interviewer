import json
from typing import Optional
import redis.asyncio as redis
from app.core.config import get_settings
from app.models.interview import InterviewSession


class SessionRepository:
    def __init__(self) -> None:
        settings = get_settings()
        self.ttl = settings.redis_session_ttl_seconds
        self._redis = redis.from_url(settings.redis_url, encoding="utf-8", decode_responses=True)
        self._fallback: dict[str, InterviewSession] = {}

    def _key(self, interview_id: str) -> str:
        return f"interview:session:{interview_id}"

    async def save(self, session: InterviewSession) -> None:
        session.touch()
        self._fallback[session.id] = session
        try:
            await self._redis.set(self._key(session.id), json.dumps(session.to_dict()), ex=self.ttl)
        except Exception:
            # Redis fallback keeps local dev/demo usable even when Redis is unavailable.
            pass

    async def get(self, interview_id: str) -> Optional[InterviewSession]:
        try:
            raw = await self._redis.get(self._key(interview_id))
            if raw:
                session = InterviewSession.from_dict(json.loads(raw))
                self._fallback[interview_id] = session
                return session
        except Exception:
            pass
        return self._fallback.get(interview_id)

    async def ping(self) -> bool:
        try:
            return bool(await self._redis.ping())
        except Exception:
            return False


session_repository = SessionRepository()
