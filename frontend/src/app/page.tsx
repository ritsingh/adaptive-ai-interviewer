"use client";

import { useEffect, useRef, useState } from "react";
import { api } from "@/lib/api";
import { useInterviewStore } from "@/store/interview-store";
import { CapturePanel } from "@/components/CapturePanel";
import { SpeechPanel } from "@/components/SpeechPanel";
import { InterviewPanel } from "@/components/InterviewPanel";
import { TechnologyPanel } from "@/components/TechnologyPanel";
import { TranscriptPanel } from "@/components/TranscriptPanel";
import { ScorePanel } from "@/components/ScorePanel";
import { TimelinePanel } from "@/components/TimelinePanel";
import { ReportPanel } from "@/components/ReportPanel";

declare global { interface Window { webkitSpeechRecognition?: any; SpeechRecognition?: any } }

export default function Home() {
  const [student, setStudent] = useState("Demo Student");
  const [project, setProject] = useState("Project Presentation");
  const [manual, setManual] = useState("We built a React and FastAPI app using PostgreSQL, Redis caching, Docker, and JWT authentication.");
  const [creating, setCreating] = useState(false);
  const recognitionRef = useRef<any>(null);
  const restartAllowedRef = useRef(false);
  const interviewId = useInterviewStore((s) => s.interviewId);
  const interviewCreated = useInterviewStore((s) => s.interviewCreated);
  const setInterviewId = useInterviewStore((s) => s.setInterviewId);
  const setTechnologies = useInterviewStore((s) => s.setTechnologies);
  const addTranscript = useInterviewStore((s) => s.addTranscript);
  const setLatestVoiceText = useInterviewStore((s) => s.setLatestVoiceText);
  const setBackgroundSttActive = useInterviewStore((s) => s.setBackgroundSttActive);
  const setTranscript = useInterviewStore((s) => s.setTranscript);
  const event = useInterviewStore((s) => s.event);

  async function startBackgroundStt(id: string) {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      event("stt", "Browser STT unavailable. Student can still submit typed answers.");
      return;
    }
    if (recognitionRef.current) return;
    const rec = new SpeechRecognition();
    recognitionRef.current = rec;
    restartAllowedRef.current = true;
    rec.lang = "en-IN";
    rec.continuous = true;
    rec.interimResults = false;
    rec.maxAlternatives = 1;
    rec.onstart = () => setBackgroundSttActive(true);
    rec.onerror = (ev: any) => event("stt:error", ev?.error || "Speech recognition error");
    rec.onend = () => {
      setBackgroundSttActive(false);
      if (restartAllowedRef.current) {
        window.setTimeout(() => {
          try { rec.start(); } catch { /* already started */ }
        }, 900);
      }
    };
    rec.onresult = async (ev: any) => {
      const text = Array.from(ev.results)
        .slice(ev.resultIndex)
        .map((r: any) => r[0]?.transcript || "")
        .join(" ")
        .trim();
      if (!text) return;
      setLatestVoiceText(text);
      addTranscript("Student", text, "speech");
      try {
        const res = await api.addContext(id, "transcript", text);
        setTechnologies(res.technologies);
      } catch (err) {
        event("stt:sync:error", err instanceof Error ? err.message : "Failed syncing speech context");
      }
    };
    try {
      rec.start();
      event("stt", "Background STT started automatically");
    } catch {
      event("stt", "Background STT is already active");
    }
  }

  async function createInterview() {
    if (interviewCreated || creating) return;
    setCreating(true);
    try {
      const res = await api.createInterview(student, project);
      setInterviewId(res.interview_id);
      addTranscript("System", `Interview created for ${student} — ${project}`, "session");
      event("session", "Interview session created in Redis-backed backend");
      await startBackgroundStt(res.interview_id);
    } finally {
      setCreating(false);
    }
  }

  async function addManual() {
    if (!interviewId || !manual.trim()) return;
    const res = await api.addContext(interviewId, "manual", manual);
    setTechnologies(res.technologies);
    addTranscript("Student", manual, "manual");
    event("context", "Manual project context added");
  }

  async function refreshTranscript() {
    if (!interviewId) return;
    const res = await api.transcript(interviewId);
    setTranscript(res.messages);
    event("transcript", "Transcript synced from Redis session");
  }

  useEffect(() => {
    return () => {
      restartAllowedRef.current = false;
      try { recognitionRef.current?.stop(); } catch { /* ignore */ }
    };
  }, []);

  return (
    <main className="min-h-screen bg-[radial-gradient(circle_at_top,#1e293b,#020617_55%)] p-4 md:p-6">
      <div className="mx-auto max-w-7xl space-y-5">
        <header className="rounded-3xl border border-slate-800 bg-slate-950/70 p-6 shadow-2xl">
          <p className="text-sm uppercase tracking-[0.25em] text-cyan-300">NavGurukul Hackathon </p>
          <h1 className="mt-2 text-3xl font-bold md:text-5xl">Challenge 2</h1>
          <p className="mt-3 max-w-3xl text-slate-400">AI-Driven Automated Interviewer for Project Presentations.</p>
        </header>

        <section className="grid gap-3 rounded-2xl border border-slate-800 bg-slate-900/70 p-4 md:grid-cols-4">
          <input disabled={interviewCreated} className="rounded-xl border border-slate-700 bg-slate-950 p-3 disabled:opacity-60" value={student} onChange={(e) => setStudent(e.target.value)} placeholder="Student name" />
          <input disabled={interviewCreated} className="rounded-xl border border-slate-700 bg-slate-950 p-3 disabled:opacity-60" value={project} onChange={(e) => setProject(e.target.value)} placeholder="Project title" />
          <button disabled={interviewCreated || creating} onClick={createInterview} className="rounded-xl bg-blue-600 px-4 py-3 font-semibold disabled:cursor-not-allowed disabled:opacity-50">{interviewCreated ? "Interview Created" : creating ? "Creating..." : "Create Interview"}</button>
          <div className="rounded-xl bg-slate-950 p-3 text-sm text-slate-400">ID: {interviewId || "not started"}</div>
        </section>

        <section className="grid gap-5 lg:grid-cols-12">
          <div className="space-y-5 lg:col-span-7"><CapturePanel /><TranscriptPanel /></div>
          <div className="space-y-5 lg:col-span-5"><SpeechPanel /><InterviewPanel /></div>
          <div className="lg:col-span-4"><TechnologyPanel /></div>
          <div className="lg:col-span-4"><ScorePanel /></div>
          <div className="lg:col-span-4"><ReportPanel /></div>
          <div className="lg:col-span-6"><TimelinePanel /></div>
          <div className="lg:col-span-6 rounded-2xl border border-slate-800 bg-slate-900/70 p-4"><div className="mb-3 flex items-center justify-between"><h2 className="text-sm font-semibold uppercase tracking-wide text-slate-300">Manual Context</h2><button disabled={!interviewId} onClick={refreshTranscript} className="rounded-lg bg-slate-700 px-3 py-2 text-xs disabled:opacity-50">Sync Transcript</button></div><textarea className="h-28 w-full rounded-xl border border-slate-700 bg-slate-950 p-3 text-sm" value={manual} onChange={(e) => setManual(e.target.value)} /><button disabled={!interviewId} onClick={addManual} className="mt-3 rounded-lg bg-emerald-600 px-4 py-2 disabled:opacity-50">Add Context</button></div>
        </section>
      </div>
    </main>
  );
}
