"use client";
import { Card } from "./Card";
import { useInterviewStore } from "@/store/interview-store";

const fields = ["technical_depth", "clarity", "originality", "implementation", "architecture", "overall"] as const;
const labels: Record<string, string> = { technical_depth: "Technical", clarity: "Clarity", originality: "Originality", implementation: "Implementation", architecture: "Architecture", overall: "Overall" };

export function ScorePanel() {
  const last = useInterviewStore((s) => s.scores[s.scores.length - 1]);
  return <Card title="Live Score">{!last ? <p className="text-sm text-slate-500">Submit an answer to generate scores.</p> : <div className="space-y-3">{fields.map((f) => <div key={f}><div className="mb-1 flex justify-between text-sm"><span>{labels[f]}</span><span>{last[f]}</span></div><div className="h-2 rounded bg-slate-800"><div className="h-2 rounded bg-cyan-400" style={{ width: `${last[f]}%` }} /></div></div>)}</div>}</Card>;
}
