import re

PATTERNS: list[tuple[str, str]] = [
    ("React", r"useState|useEffect|jsx|tsx|react"),
    ("Next.js", r"next\.config|app/router|next/image|nextjs|next\.js"),
    ("Django", r"urlpatterns|django|manage\.py|settings\.py"),
    ("FastAPI", r"fastapi|uvicorn|pydantic|@app\.(get|post)"),
    ("NestJS", r"@Controller|@Injectable|nestjs"),
    ("PostgreSQL", r"postgres|postgresql|psql|serial primary key"),
    ("MySQL", r"mysql|innodb"),
    ("MongoDB", r"mongodb|mongoose|db\.collection"),
    ("Redis", r"redis|cache invalidation|ttl"),
    ("Docker", r"dockerfile|docker compose|docker-compose|container"),
    ("JWT", r"jwt|jsonwebtoken|bearer token|access token"),
    ("AWS", r"aws|lambda|s3|ecs|cloudfront|route53"),
    ("REST API", r"/api/|rest|endpoint|http method|get post put delete"),
    ("SQL", r"select\s+.+\s+from|insert\s+into|update\s+.+\s+set"),
]


def detect_technologies(text: str, source: str) -> list[dict]:
    detected: list[dict] = []
    for name, pattern in PATTERNS:
        if re.search(pattern, text, flags=re.IGNORECASE | re.DOTALL):
            detected.append({"name": name, "confidence": 0.86, "source": source})
    return detected
