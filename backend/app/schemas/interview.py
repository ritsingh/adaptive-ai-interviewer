from datetime import datetime
from enum import Enum
from pydantic import BaseModel, Field


class ContextKind(str, Enum):
    ocr = "ocr"
    transcript = "transcript"
    manual = "manual"


class InterviewCreate(BaseModel):
    student_name: str = Field(default="Student", max_length=120)
    project_title: str = Field(default="Project Presentation", max_length=160)


class InterviewCreated(BaseModel):
    interview_id: str
    student_name: str
    project_title: str
    created_at: datetime


class ContextIn(BaseModel):
    kind: ContextKind
    text: str = Field(min_length=1, max_length=12000)


class QuestionRequest(BaseModel):
    difficulty: str = Field(default="auto", pattern="^(auto|beginner|intermediate|advanced)$")


class QuestionOut(BaseModel):
    question_id: str
    question: str
    difficulty: str
    reason: str


class AnswerIn(BaseModel):
    question_id: str
    answer: str = Field(min_length=1, max_length=12000)
    source: str = Field(default="text", pattern="^(text|voice|mixed)$")


class Score(BaseModel):
    technical_depth: int
    clarity: int
    originality: int
    implementation: int
    architecture: int
    overall: int


class AnswerOut(BaseModel):
    score: Score
    follow_up: str
    feedback: list[str]


class Technology(BaseModel):
    name: str
    confidence: float
    source: str


class TranscriptMessage(BaseModel):
    speaker: str
    text: str
    kind: str
    created_at: datetime


class TranscriptOut(BaseModel):
    interview_id: str
    messages: list[TranscriptMessage]
    downloadable_text: str


class ReportOut(BaseModel):
    interview_id: str
    student_name: str
    project_title: str
    technologies: list[Technology]
    questions: list[dict]
    scores: list[Score]
    strengths: list[str]
    improvements: list[str]
    final_recommendation: str
    transcript: list[TranscriptMessage]
