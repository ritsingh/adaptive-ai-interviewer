import httpx
from app.core.config import get_settings


class LocalLLMProvider:
    async def generate(self, prompt: str, max_tokens: int = 180) -> str:
        settings = get_settings()
        if settings.llm_provider == "ollama":
            return await self._generate_ollama(prompt, max_tokens)
        return self._generate_fallback(prompt)

    async def _generate_ollama(self, prompt: str, max_tokens: int) -> str:
        settings = get_settings()
        url = f"{settings.ollama_base_url.rstrip('/')}/api/generate"
        payload = {
            "model": settings.ollama_model,
            "prompt": prompt,
            "stream": False,
            "options": {"num_predict": max_tokens, "temperature": 0.35},
        }
        async with httpx.AsyncClient(timeout=35) as client:
            response = await client.post(url, json=payload)
            response.raise_for_status()
            return response.json().get("response", "").strip()

    def _generate_fallback(self, prompt: str) -> str:
        lower = prompt.lower()
        if "follow-up" in lower or "follow up" in lower:
            if "redis" in lower:
                return "How would you handle cache invalidation and stale reads when Redis nodes are distributed?"
            if "jwt" in lower:
                return "How would you revoke or rotate compromised JWT tokens without forcing all users to log out?"
            return "Can you explain the trade-offs and failure modes of this implementation choice?"
        if "redis" in lower:
            return "Why did you choose Redis for this project, and how do you prevent stale cached data?"
        if "jwt" in lower:
            return "Why did you choose JWT authentication, and how do you handle token expiry securely?"
        if "postgres" in lower or "sql" in lower:
            return "How did you design your database schema, indexes, and query flow for scalability?"
        if "react" in lower or "next" in lower:
            return "How did you structure frontend state, API calls, and rendering for performance?"
        return "What is the most important technical decision in your project, and why did you choose it?"


llm_provider = LocalLLMProvider()
