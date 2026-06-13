import { create } from "zustand";
import type { Question, Score, Technology, TranscriptMessage } from "@/lib/api";

type Timeline = { at: string; type: string; text: string };

type State = {
  interviewId?: string;
  interviewCreated: boolean;
  screenShared: boolean;
  backgroundOcrActive: boolean;
  backgroundSttActive: boolean;
  technologies: Technology[];
  transcript: TranscriptMessage[];
  ocrText: string[];
  latestVoiceText: string;
  currentQuestion?: Question;
  scores: Score[];
  feedback: string[];
  timeline: Timeline[];
  setInterviewId: (id: string) => void;
  setScreenShared: (value: boolean) => void;
  setBackgroundOcrActive: (value: boolean) => void;
  setBackgroundSttActive: (value: boolean) => void;
  setTechnologies: (items: Technology[]) => void;
  addTranscript: (speaker: string, text: string, kind?: string) => void;
  setTranscript: (items: TranscriptMessage[]) => void;
  addOcr: (text: string) => void;
  setLatestVoiceText: (text: string) => void;
  setQuestion: (q: Question) => void;
  addScore: (s: Score) => void;
  addFeedback: (f: string[]) => void;
  event: (type: string, text: string) => void;
};

export const useInterviewStore = create<State>((set) => ({
  interviewCreated: false,
  screenShared: false,
  backgroundOcrActive: false,
  backgroundSttActive: false,
  technologies: [],
  transcript: [],
  ocrText: [],
  latestVoiceText: "",
  scores: [],
  feedback: [],
  timeline: [],
  setInterviewId: (id) => set({ interviewId: id, interviewCreated: true }),
  setScreenShared: (value) => set({ screenShared: value }),
  setBackgroundOcrActive: (value) => set({ backgroundOcrActive: value }),
  setBackgroundSttActive: (value) => set({ backgroundSttActive: value }),
  setTechnologies: (items) => set({ technologies: items }),
  addTranscript: (speaker, text, kind = "message") =>
    set((s) => ({ transcript: [...s.transcript, { speaker, text, kind, created_at: new Date().toISOString() }].slice(-300) })),
  setTranscript: (items) => set({ transcript: items.slice(-300) }),
  addOcr: (text) => set((s) => ({ ocrText: [...s.ocrText, text].slice(-20) })),
  setLatestVoiceText: (text) => set({ latestVoiceText: text }),
  setQuestion: (q) => set({ currentQuestion: q }),
  addScore: (score) => set((s) => ({ scores: [...s.scores, score] })),
  addFeedback: (items) => set((s) => ({ feedback: [...items, ...s.feedback].slice(0, 12) })),
  event: (type, text) => set((s) => ({ timeline: [{ at: new Date().toLocaleTimeString(), type, text }, ...s.timeline].slice(0, 50) })),
}));
