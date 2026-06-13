"use client";

import { Card } from "./Card";
import { useInterviewStore } from "@/store/interview-store";

export function SpeechPanel() {
  const active = useInterviewStore((s) => s.backgroundSttActive);
  const latestVoiceText = useInterviewStore((s) => s.latestVoiceText);
  return (
    <Card title="Background Speech Capture">
      <div className="space-y-2 text-sm text-slate-300">
        <p className="rounded-xl bg-slate-950 p-3">STT: <span className={active ? "text-emerald-300" : "text-slate-500"}>{active ? "running in background" : "waiting for interview"}</span></p>
        <p className="text-xs text-slate-500">The manual STT button is hidden. Speech capture starts after interview creation using continuous browser STT for low-latency demo runtime.</p>
        {latestVoiceText && <p className="rounded-xl border border-purple-900 bg-purple-950/30 p-3">Latest voice: {latestVoiceText}</p>}
      </div>
    </Card>
  );
}
