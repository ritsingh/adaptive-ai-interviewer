"use client";

import { useEffect, useMemo, useState } from "react";
import { api } from "@/lib/api";
import { useInterviewStore } from "@/store/interview-store";
import { Card } from "./Card";

export function InterviewPanel() {
  const [answer, setAnswer] = useState("");
  const [busy, setBusy] = useState(false);
  const [answerSource, setAnswerSource] = useState<"text" | "voice" | "mixed">("text");
  const interviewId = useInterviewStore((s) => s.interviewId);
  const q = useInterviewStore((s) => s.currentQuestion);
  const latestVoiceText = useInterviewStore((s) => s.latestVoiceText);
  const setQuestion = useInterviewStore((s) => s.setQuestion);
  const addScore = useInterviewStore((s) => s.addScore);
  const addFeedback = useInterviewStore((s) => s.addFeedback);
  const addTranscript = useInterviewStore((s) => s.addTranscript);
  const event = useInterviewStore((s) => s.event);

  const canSubmit = useMemo(() => Boolean(q && (answer.trim() || latestVoiceText.trim()) && !busy), [q, answer, latestVoiceText, busy]);

  function speak(text: string) {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = "en-IN";
    utterance.rate = 0.95;
    window.speechSynthesis.speak(utterance);
  }

  async function nextQuestion() {
    if (!interviewId || busy) return;
    setBusy(true);
    try {
      const question = await api.question(interviewId);
      setQuestion(question);
      addTranscript("AI Interviewer", question.question, "question");
      event("question", question.question);
      speak(question.question);
    } finally {
      setBusy(false);
    }
  }

  async function submitAnswer() {
    if (!interviewId || !q || busy) return;
    const textAnswer = answer.trim();
    const voiceAnswer = latestVoiceText.trim();
    const finalAnswer = textAnswer || voiceAnswer;
    const source = textAnswer && voiceAnswer ? "mixed" : textAnswer ? answerSource : "voice";
    if (!finalAnswer) return;
    setBusy(true);
    try {
      const res = await api.answer(interviewId, q.question_id, finalAnswer, source);
      addTranscript("Student", finalAnswer, `answer:${source}`);
      addTranscript("AI Interviewer", res.follow_up, "follow_up");
      addScore(res.score);
      addFeedback([...res.feedback, `Follow-up: ${res.follow_up}`]);
      event("answer", `Scored ${res.score.overall}/100. Follow-up generated.`);
      speak(res.follow_up);
      setAnswer("");
      setAnswerSource("text");
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    if (!q) return;
    setAnswer("");
  }, [q?.question_id]);

  return (
    <Card title="AI Interviewer">
      <div className="space-y-3">
        <button disabled={!interviewId || busy} className="rounded-lg bg-cyan-600 px-4 py-2 font-semibold disabled:cursor-not-allowed disabled:opacity-50" onClick={nextQuestion}>{busy ? "Working..." : "Generate Question"}</button>
        {q && <div className="rounded-xl border border-cyan-800 bg-cyan-950/40 p-3"><div className="flex items-start justify-between gap-3"><div><p className="font-medium">{q.question}</p><p className="mt-1 text-xs text-slate-400">Difficulty: {q.difficulty}</p></div><button onClick={() => speak(q.question)} className="rounded-lg bg-slate-800 px-3 py-1 text-xs">Replay Audio</button></div></div>}
        <textarea value={answer} onChange={(e) => { setAnswer(e.target.value); setAnswerSource("text"); }} placeholder="Type answer here, or leave empty and submit latest voice transcript..." className="h-28 w-full rounded-xl border border-slate-700 bg-slate-950 p-3 text-sm" />
        <div className="rounded-xl bg-slate-950 p-3 text-xs text-slate-400">Voice answer candidate: {latestVoiceText || "No voice answer captured yet."}</div>
        <button disabled={!canSubmit} onClick={submitAnswer} className="rounded-lg bg-emerald-600 px-4 py-2 font-semibold disabled:cursor-not-allowed disabled:opacity-50">Submit Answer</button>
      </div>
    </Card>
  );
}
