from dataclasses import asdict, dataclass, field
from datetime import datetime, timezone
from uuid import uuid4


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


@dataclass
class ContextItem:
    kind: str
    text: str
    created_at: datetime = field(default_factory=utcnow)

    def to_dict(self) -> dict:
        data = asdict(self)
        data["created_at"] = self.created_at.isoformat()
        return data

    @classmethod
    def from_dict(cls, data: dict) -> "ContextItem":
        return cls(kind=data["kind"], text=data["text"], created_at=datetime.fromisoformat(data["created_at"]))


@dataclass
class TranscriptItem:
    speaker: str
    text: str
    kind: str = "message"
    created_at: datetime = field(default_factory=utcnow)

    def to_dict(self) -> dict:
        data = asdict(self)
        data["created_at"] = self.created_at.isoformat()
        return data

    @classmethod
    def from_dict(cls, data: dict) -> "TranscriptItem":
        return cls(speaker=data["speaker"], text=data["text"], kind=data.get("kind", "message"), created_at=datetime.fromisoformat(data["created_at"]))


@dataclass
class QuestionItem:
    id: str
    text: str
    difficulty: str
    reason: str
    answer: str | None = None
    score: dict | None = None

    def to_dict(self) -> dict:
        return asdict(self)

    @classmethod
    def from_dict(cls, data: dict) -> "QuestionItem":
        return cls(**data)


@dataclass
class InterviewSession:
    student_name: str
    project_title: str
    id: str = field(default_factory=lambda: str(uuid4()))
    created_at: datetime = field(default_factory=utcnow)
    updated_at: datetime = field(default_factory=utcnow)
    context: list[ContextItem] = field(default_factory=list)
    questions: list[QuestionItem] = field(default_factory=list)
    technologies: dict[str, dict] = field(default_factory=dict)
    transcript: list[TranscriptItem] = field(default_factory=list)
    asked_topics: list[str] = field(default_factory=list)
    cached_report: dict | None = None

    def touch(self) -> None:
        self.updated_at = utcnow()

    def to_dict(self) -> dict:
        return {
            "id": self.id,
            "student_name": self.student_name,
            "project_title": self.project_title,
            "created_at": self.created_at.isoformat(),
            "updated_at": self.updated_at.isoformat(),
            "context": [c.to_dict() for c in self.context],
            "questions": [q.to_dict() for q in self.questions],
            "technologies": self.technologies,
            "transcript": [t.to_dict() for t in self.transcript],
            "asked_topics": self.asked_topics,
            "cached_report": self.cached_report,
        }

    @classmethod
    def from_dict(cls, data: dict) -> "InterviewSession":
        session = cls(
            id=data["id"],
            student_name=data["student_name"],
            project_title=data["project_title"],
            created_at=datetime.fromisoformat(data["created_at"]),
            updated_at=datetime.fromisoformat(data.get("updated_at", data["created_at"])),
        )
        session.context = [ContextItem.from_dict(item) for item in data.get("context", [])]
        session.questions = [QuestionItem.from_dict(item) for item in data.get("questions", [])]
        session.technologies = data.get("technologies", {})
        session.transcript = [TranscriptItem.from_dict(item) for item in data.get("transcript", [])]
        session.asked_topics = data.get("asked_topics", [])
        session.cached_report = data.get("cached_report")
        return session
