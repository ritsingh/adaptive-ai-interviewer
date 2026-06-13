from fastapi import APIRouter, HTTPException
from fastapi.responses import PlainTextResponse
from app.repositories.session_repository import session_repository
from app.schemas.interview import AnswerIn, AnswerOut, ContextIn, InterviewCreate, InterviewCreated, QuestionOut, QuestionRequest, ReportOut, TranscriptOut
from app.services.interview_service import interview_service

router = APIRouter(prefix="/api/v1", tags=["interviews"])


@router.post("/interviews", response_model=InterviewCreated)
async def create_interview(payload: InterviewCreate):
    session = await interview_service.create(payload.student_name, payload.project_title)
    return InterviewCreated(interview_id=session.id, student_name=session.student_name, project_title=session.project_title, created_at=session.created_at)


@router.post("/interviews/{interview_id}/context")
async def add_context(interview_id: str, payload: ContextIn):
    try:
        session = await interview_service.add_context(interview_id, payload.kind.value, payload.text)
        return {"ok": True, "context_items": len(session.context), "technologies": list(session.technologies.values())}
    except KeyError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc


@router.post("/interviews/{interview_id}/question", response_model=QuestionOut)
async def question(interview_id: str, payload: QuestionRequest):
    try:
        item = await interview_service.generate_question(interview_id, payload.difficulty)
        return QuestionOut(question_id=item.id, question=item.text, difficulty=item.difficulty, reason=item.reason)
    except KeyError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc


@router.post("/interviews/{interview_id}/answer", response_model=AnswerOut)
async def answer(interview_id: str, payload: AnswerIn):
    try:
        score, follow_up, feedback = await interview_service.answer(interview_id, payload.question_id, payload.answer, payload.source)
        return AnswerOut(score=score, follow_up=follow_up, feedback=feedback)
    except KeyError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc


@router.get("/interviews/{interview_id}/report", response_model=ReportOut)
async def report(interview_id: str):
    try:
        return await interview_service.report(interview_id)
    except KeyError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc


@router.get("/interviews/{interview_id}/transcript", response_model=TranscriptOut)
async def transcript(interview_id: str):
    try:
        return await interview_service.transcript(interview_id)
    except KeyError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc


@router.get("/interviews/{interview_id}/transcript.txt", response_class=PlainTextResponse)
async def transcript_text(interview_id: str):
    try:
        data = await interview_service.transcript(interview_id)
        return data["downloadable_text"]
    except KeyError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc


@router.get("/runtime")
async def runtime():
    return {"redis": await session_repository.ping()}
