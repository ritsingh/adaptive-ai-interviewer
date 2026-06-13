const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8000";

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers: { "Content-Type": "application/json", ...(init?.headers || {}) },
    cache: "no-store",
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json() as Promise<T>;
}

export type Score = { technical_depth: number; clarity: number; originality: number; implementation: number; architecture: number; overall: number };
export type Question = { question_id: string; question: string; difficulty: string; reason: string };
export type Technology = { name: string; confidence: number; source: string };
export type TranscriptMessage = { speaker: string; text: string; kind: string; created_at: string };
export type TranscriptOut = { interview_id: string; messages: TranscriptMessage[]; downloadable_text: string };

export const api = {
  createInterview: (student_name: string, project_title: string) =>
    request<{ interview_id: string; student_name: string; project_title: string; created_at: string }>("/api/v1/interviews", { method: "POST", body: JSON.stringify({ student_name, project_title }) }),
  addContext: (interviewId: string, kind: "ocr" | "transcript" | "manual", text: string) =>
    request<{ ok: boolean; technologies: Technology[] }>(`/api/v1/interviews/${interviewId}/context`, { method: "POST", body: JSON.stringify({ kind, text }) }),
  question: (interviewId: string) =>
    request<Question>(`/api/v1/interviews/${interviewId}/question`, { method: "POST", body: JSON.stringify({ difficulty: "auto" }) }),
  answer: (interviewId: string, question_id: string, answer: string, source: "text" | "voice" | "mixed" = "text") =>
    request<{ score: Score; follow_up: string; feedback: string[] }>(`/api/v1/interviews/${interviewId}/answer`, { method: "POST", body: JSON.stringify({ question_id, answer, source }) }),
  report: (interviewId: string) => request<any>(`/api/v1/interviews/${interviewId}/report`),
  transcript: (interviewId: string) => request<TranscriptOut>(`/api/v1/interviews/${interviewId}/transcript`),
  transcriptTextUrl: (interviewId: string) => `${API_BASE}/api/v1/interviews/${interviewId}/transcript.txt`,
};
