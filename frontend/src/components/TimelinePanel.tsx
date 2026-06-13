"use client";
import { Card } from "./Card";
import { useInterviewStore } from "@/store/interview-store";

export function TimelinePanel() {
  const timeline = useInterviewStore((s) => s.timeline);
  return <Card title="Interview Timeline"><div className="max-h-56 space-y-2 overflow-auto text-sm">{timeline.length === 0 ? <p className="text-slate-500">Events will appear here.</p> : timeline.map((e, i) => <div key={i} className="border-l border-slate-700 pl-3"><span className="text-xs text-slate-500">{e.at} · {e.type}</span><p>{e.text}</p></div>)}</div></Card>;
}
