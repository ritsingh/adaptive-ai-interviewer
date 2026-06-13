"use client";
import { api } from "@/lib/api";
import { Card } from "./Card";
import { useInterviewStore } from "@/store/interview-store";

export function TranscriptPanel() {
  const lines = useInterviewStore((s) => s.transcript);
  const interviewId = useInterviewStore((s) => s.interviewId);

  function downloadLocalTranscript() {
    const content = lines.map((l) => `[${new Date(l.created_at).toLocaleString()}] ${l.speaker}: ${l.text}`).join("\n");
    const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `interview-transcript-${interviewId || "local"}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <Card title="Complete Transcript">
      <div className="mb-3 flex justify-end gap-2">
        <button disabled={!lines.length} onClick={downloadLocalTranscript} className="rounded-lg bg-slate-700 px-3 py-2 text-xs disabled:opacity-50">Download Local Transcript</button>
        {/* {interviewId && <a href={api.transcriptTextUrl(interviewId)} className="rounded-lg bg-cyan-700 px-3 py-2 text-xs" download>Download Server Transcript</a>} */}
      </div>
      <div className="max-h-72 space-y-2 overflow-auto text-sm text-slate-300">
        {lines.length === 0 ? "Transcript will include AI questions, student speech, typed answers, follow-ups, and system events." : lines.map((l, i) => (
          <div key={i} className="rounded-xl border border-slate-800 bg-slate-950/60 p-2">
            <p className="text-xs text-slate-500">{new Date(l.created_at).toLocaleTimeString()} · {l.kind}</p>
            <p><span className="font-semibold text-cyan-300">{l.speaker}:</span> {l.text}</p>
          </div>
        ))}
      </div>
    </Card>
  );
}
