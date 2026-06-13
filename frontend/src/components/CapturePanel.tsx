"use client";

import { useEffect, useRef, useState } from "react";
import Tesseract from "tesseract.js";
import { api } from "@/lib/api";
import { useInterviewStore } from "@/store/interview-store";
import { Card } from "./Card";

const OCR_INTERVAL_MS = 5000;
const MAX_OCR_WIDTH = 960;

function signature(text: string) {
  return text.replace(/\s+/g, " ").trim().slice(0, 400);
}

export function CapturePanel() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const timerRef = useRef<number | null>(null);
  const lastSignatureRef = useRef("");
  const runningRef = useRef(false);
  const [busy, setBusy] = useState(false);
  const interviewId = useInterviewStore((s) => s.interviewId);
  const screenShared = useInterviewStore((s) => s.screenShared);
  const backgroundOcrActive = useInterviewStore((s) => s.backgroundOcrActive);
  const setScreenShared = useInterviewStore((s) => s.setScreenShared);
  const setBackgroundOcrActive = useInterviewStore((s) => s.setBackgroundOcrActive);
  const addOcr = useInterviewStore((s) => s.addOcr);
  const setTechnologies = useInterviewStore((s) => s.setTechnologies);
  const event = useInterviewStore((s) => s.event);

  async function startScreen() {
    if (!interviewId || screenShared) return;
    const stream = await navigator.mediaDevices.getDisplayMedia({ video: { frameRate: 5 }, audio: false });
    if (videoRef.current) videoRef.current.srcObject = stream;
    stream.getVideoTracks()[0]?.addEventListener("ended", () => {
      setScreenShared(false);
      setBackgroundOcrActive(false);
      if (timerRef.current) window.clearInterval(timerRef.current);
      timerRef.current = null;
      event("screen", "Screen sharing stopped");
    });
    setScreenShared(true);
    setBackgroundOcrActive(true);
    event("screen", "Screen sharing started. Background OCR is running.");
  }

  useEffect(() => {
    if (!screenShared || !interviewId || !videoRef.current) return;

    async function runOptimizedOcr() {
      if (runningRef.current || !videoRef.current || !interviewId) return;
      const v = videoRef.current;
      if (!v.videoWidth || !v.videoHeight) return;
      runningRef.current = true;
      setBusy(true);
      try {
        const scale = Math.min(1, MAX_OCR_WIDTH / v.videoWidth);
        const canvas = document.createElement("canvas");
        canvas.width = Math.floor(v.videoWidth * scale);
        canvas.height = Math.floor(v.videoHeight * scale);
        const ctx = canvas.getContext("2d", { alpha: false });
        if (!ctx) return;
        ctx.drawImage(v, 0, 0, canvas.width, canvas.height);
        const result = await Tesseract.recognize(canvas, "eng", { logger: () => undefined });
        const text = result.data.text.trim();
        const sig = signature(text);
        if (text.length > 20 && sig && sig !== lastSignatureRef.current) {
          lastSignatureRef.current = sig;
          addOcr(text);
          const res = await api.addContext(interviewId, "ocr", text);
          setTechnologies(res.technologies);
          event("ocr", `Background OCR captured ${text.length} characters`);
        }
      } catch (err) {
        event("ocr:error", err instanceof Error ? err.message : "OCR failed");
      } finally {
        setBusy(false);
        runningRef.current = false;
      }
    }

    void runOptimizedOcr();
    timerRef.current = window.setInterval(runOptimizedOcr, OCR_INTERVAL_MS);
    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
      timerRef.current = null;
    };
  }, [screenShared, interviewId, addOcr, setTechnologies, event, setBackgroundOcrActive]);

  return (
    <Card title="Screen Understanding">
      <div className="space-y-3">
        <video ref={videoRef} autoPlay muted playsInline className="aspect-video w-full rounded-xl bg-black object-contain" />
        <div className="flex flex-wrap items-center gap-2 text-sm text-slate-400">
          <button disabled={!interviewId || screenShared} className="rounded-lg bg-blue-600 px-4 py-2 font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50" onClick={startScreen}>Start Screen</button>
          <span className="rounded-full bg-slate-950 px-3 py-1">OCR: {backgroundOcrActive ? busy ? "reading" : "background active" : "waiting"}</span>
          <span className="text-xs">OCR runs every {OCR_INTERVAL_MS / 1000}s on a downscaled frame and skips duplicate frames.</span>
        </div>
      </div>
    </Card>
  );
}
