from uuid import uuid4
from app.core.config import get_settings
from app.models.interview import ContextItem, InterviewSession, QuestionItem, TranscriptItem
from app.repositories.session_repository import session_repository
from app.services.llm_provider import llm_provider
from app.services.scoring import score_answer, feedback_for_score
from app.services.technology_detector import detect_technologies
from difflib import SequenceMatcher


class InterviewService:
    async def create(self, student_name: str, project_title: str) -> InterviewSession:
        session = InterviewSession(student_name=student_name, project_title=project_title)
        session.transcript.append(TranscriptItem(speaker="System", kind="session", text=f"Interview created for {student_name} — {project_title}"))
        await session_repository.save(session)
        return session

    async def get(self, interview_id: str) -> InterviewSession:
        session = await session_repository.get(interview_id)
        if not session:
            raise KeyError("Interview not found")
        return session

    async def add_context(self, interview_id: str, kind: str, text: str) -> InterviewSession:
        settings = get_settings()
        session = await self.get(interview_id)
        clean = " ".join(text.split())[:12000]
        session.context.append(ContextItem(kind=kind, text=clean))
        session.context = session.context[-settings.interview_max_context_items :]

        if kind == "transcript":
            session.transcript.append(TranscriptItem(speaker="Student", kind="speech", text=clean))
        elif kind == "manual":
            session.transcript.append(TranscriptItem(speaker="Student", kind="manual", text=clean))

        for tech in detect_technologies(clean, kind):
            existing = session.technologies.get(tech["name"])
            if not existing or tech["confidence"] > existing["confidence"]:
                session.technologies[tech["name"]] = tech
        session.cached_report = None
        await session_repository.save(session)
        return session

    async def generate_question(self, interview_id: str, difficulty: str = "auto") -> QuestionItem:
        session = await self.get(interview_id)
        context = self._context_summary(session)
        level = self._difficulty(session, difficulty)
        topic = self._next_topic(session)

        asked_questions = "\n".join([f"- {q.text}" for q in session.questions[-12:]]) or "None"

        final_question = None

        for _ in range(3):
            prompt = f"""
    You are a senior engineering interviewer for a project presentation.
    Generate exactly one NEW concise, context-aware interview question.

    Student: {session.student_name}
    Project: {session.project_title}
    Difficulty: {level}
    Current topic: {topic}
    Detected technologies: {', '.join(session.technologies.keys()) or 'unknown'}

    Previously asked questions:
    {asked_questions}

    Recent context:
    {context}

    Rules:
    - Ask about the current topic only: {topic}
    - Do NOT repeat previous questions.
    - Do NOT ask the same concept again.
    - Ask implementation, trade-offs, architecture, debugging, security, scalability, testing, deployment, or performance.
    - Avoid generic HR questions.
    - Maximum 25 words.
    """.strip()

            text = await llm_provider.generate(prompt, max_tokens=90)
            question = self._clean_question(text)

            if not self._is_duplicate_question(question, session):
                final_question = question
                break

        if not final_question:
            final_question = self._fallback_question(topic, session)

        item = QuestionItem(
            id=str(uuid4()),
            text=final_question,
            difficulty=level,
            reason=f"Generated from topic rotation: {topic}"
        )

        session.questions.append(item)
        session.asked_topics.append(topic)
        session.asked_topics = session.asked_topics[-20:]

        session.transcript.append(
            TranscriptItem(
                speaker="AI Interviewer",
                kind="question",
                text=final_question
            )
        )

        session.cached_report = None
        await session_repository.save(session)
        return item
    
    async def answer(self, interview_id: str, question_id: str, answer: str, source: str = "text") -> tuple[dict, str, list[str]]:
        session = await self.get(interview_id)
        question = next((q for q in session.questions if q.id == question_id), None)
        if question is None:
            raise KeyError("Question not found")
        clean_answer = " ".join(answer.split())[:12000]
        score = score_answer(clean_answer)
        question.answer = clean_answer
        question.score = score
        session.transcript.append(TranscriptItem(speaker="Student", kind=f"answer:{source}", text=clean_answer))
        prompt = f"""
Create one adaptive follow-up question.
Original question: {question.text}
Student answer: {clean_answer}
Score: {score['overall']}/100
Detected technologies: {', '.join(session.technologies.keys()) or 'unknown'}

Rules:
- Ask one follow-up only.
- Go deeper if score is high; simplify if score is low.
- Maximum 25 words.
""".strip()
        follow_up = self._clean_question(await llm_provider.generate(prompt, max_tokens=90))
        session.transcript.append(TranscriptItem(speaker="AI Interviewer", kind="follow_up", text=follow_up))
        session.cached_report = None
        await session_repository.save(session)
        return score, follow_up, feedback_for_score(score)

    async def report(self, interview_id: str) -> dict:
        session = await self.get(interview_id)
        if session.cached_report:
            return session.cached_report
        scores = [q.score for q in session.questions if q.score]
        avg = round(sum(s["overall"] for s in scores) / len(scores)) if scores else 0
        strengths = ["Understands core project decisions", "Can connect implementation to technology choices"] if avg >= 70 else ["Has a working project foundation"]
        improvements = ["Explain scalability and failure cases", "Use more concrete metrics and examples"]
        report = {
            "interview_id": session.id,
            "student_name": session.student_name,
            "project_title": session.project_title,
            "technologies": list(session.technologies.values()),
            "questions": [q.to_dict() for q in session.questions],
            "scores": scores,
            "strengths": strengths,
            "improvements": improvements,
            "final_recommendation": "Ready for next round" if avg >= 75 else "Needs additional technical mentoring before next round",
            "transcript": [t.to_dict() for t in session.transcript],
        }
        session.cached_report = report
        await session_repository.save(session)
        return report

    async def transcript(self, interview_id: str) -> dict:
        session = await self.get(interview_id)
        messages = [t.to_dict() for t in session.transcript]
        text = "\n".join([f"[{m['created_at']}] {m['speaker']}: {m['text']}" for m in messages])
        return {"interview_id": session.id, "messages": messages, "downloadable_text": text}

    def _context_summary(self, session: InterviewSession) -> str:
        return "\n".join([f"[{c.kind}] {c.text[:600]}" for c in session.context[-8:]])[-4000:]

    def _difficulty(self, session: InterviewSession, requested: str) -> str:
        if requested != "auto":
            return requested
        scores = [q.score["overall"] for q in session.questions if q.score]
        if not scores:
            return "intermediate"
        avg = sum(scores) / len(scores)
        if avg >= 82:
            return "advanced"
        if avg < 60:
            return "beginner"
        return "intermediate"

    def _clean_question(self, text: str) -> str:
        first = text.strip().split("\n")[0].strip(" -\t\"")
        if not first.endswith("?"):
            first = first.rstrip(".") + "?"
        return first[:240]
    
    def _next_topic(self, session: InterviewSession) -> str:
        topics = [
            "project overview",
            "architecture",
            "database design",
            "authentication and authorization",
            "api design",
            "scalability",
            "performance optimization",
            "security",
            "deployment",
            "error handling",
            "testing",
            "monitoring",
            "trade-offs",
            "future improvements",
        ]

        for topic in topics:
            if topic not in session.asked_topics:
                return topic

        return topics[len(session.questions) % len(topics)]

    def _is_duplicate_question(self, question: str, session: InterviewSession) -> bool:
        for old in session.questions:
            similarity = SequenceMatcher(
                None,
                question.lower(),
                old.text.lower()
            ).ratio()

            if similarity > 0.72:
                return True

        return False

    def _fallback_question(self, topic: str, session: InterviewSession) -> str:
        techs = list(session.technologies.keys())
        primary_tech = techs[0] if techs else "your main technology"

        fallback_questions = {
            "project overview": f"What core problem does {session.project_title} solve, and who is the primary user?",
            "architecture": f"How is the architecture of {session.project_title} structured across frontend, backend, and data layers?",
            "database design": "How did you design your database schema, and what trade-offs did you consider?",
            "authentication and authorization": "How does your project handle authentication, authorization, and secure user access?",
            "api design": "How did you design your APIs, and how do you handle validation and errors?",
            "scalability": "How would your system handle a sudden increase in users or concurrent requests?",
            "performance optimization": f"What performance bottlenecks might appear in {primary_tech}, and how would you optimize them?",
            "security": "What security risks exist in your project, and how have you mitigated them?",
            "deployment": "How would you deploy this project reliably in a production environment?",
            "error handling": "How does your application handle failures, exceptions, and unexpected user behavior?",
            "testing": "What testing strategy would you use to validate this project end to end?",
            "monitoring": "What metrics and logs would you monitor after deploying this project?",
            "trade-offs": "What is one major technical trade-off you made, and why did you choose that approach?",
            "future improvements": "What would you improve next if you had more time to work on this project?",
        }

        return fallback_questions.get(
            topic,
            f"Can you explain one important implementation decision you made using {primary_tech}?"
        )


interview_service = InterviewService()
