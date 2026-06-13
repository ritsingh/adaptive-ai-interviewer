import re

TECH_TERMS = ["cache", "scale", "index", "security", "latency", "database", "api", "queue", "auth", "docker", "test"]
FILLERS = ["um", "uh", "like", "basically", "actually"]


def clamp(value: int) -> int:
    return max(0, min(100, value))


def score_answer(answer: str) -> dict:
    words = re.findall(r"\w+", answer.lower())
    count = len(words)
    tech_hits = sum(1 for t in TECH_TERMS if t in answer.lower())
    filler_hits = sum(words.count(f) for f in FILLERS)

    technical_depth = clamp(35 + tech_hits * 8 + min(count, 80) // 4)
    clarity = clamp(85 - filler_hits * 5 if count > 20 else 55 + count)
    originality = clamp(55 + (12 if "i built" in answer.lower() or "we built" in answer.lower() else 0) + min(tech_hits * 5, 25))
    implementation = clamp(45 + (15 if any(x in answer.lower() for x in ["implemented", "used", "created", "deployed"]) else 0) + min(tech_hits * 6, 30))
    architecture = clamp(40 + (20 if any(x in answer.lower() for x in ["scale", "latency", "queue", "cache", "load"]) else 0) + min(tech_hits * 5, 30))
    overall = round((technical_depth + clarity + originality + implementation + architecture) / 5)

    return {
        "technical_depth": technical_depth,
        "clarity": clarity,
        "originality": originality,
        "implementation": implementation,
        "architecture": architecture,
        "overall": overall,
    }


def feedback_for_score(score: dict) -> list[str]:
    feedback = []
    if score["technical_depth"] >= 75:
        feedback.append("Strong technical depth with implementation-aware explanation.")
    else:
        feedback.append("Add more implementation details, trade-offs, and failure cases.")
    if score["architecture"] >= 75:
        feedback.append("Good architectural reasoning around scalability or performance.")
    else:
        feedback.append("Discuss scalability, latency, security, and operational concerns more clearly.")
    if score["clarity"] < 70:
        feedback.append("Improve clarity by structuring answers as problem, decision, reason, and result.")
    return feedback
